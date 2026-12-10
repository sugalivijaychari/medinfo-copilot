#!/usr/bin/env bash
# Put the current code on AWS. Needs the AWS CLI, Docker and the infrastructure from infra/.
#   ./deploy.sh                  build and release both the API and the interface
#   ./deploy.sh api              only the API: the Lambda function, and the server while it runs
#   ./deploy.sh site             only the interface
#   ./deploy.sh schema           create the function's tables and database role (once)
#   ./deploy.sh labels           download the public labels on the server and index them
#                                (name some, as in "labels sprycel hydrea", to fetch only those)
#   ./deploy.sh function-labels  the same for the function, indexed from this machine
#   ./deploy.sh logs             the last lines the API wrote on the server
#   ./deploy.sh function-logs    the function's logs from the last half hour
set -euo pipefail
cd "$(dirname "$0")"

# Git Bash on Windows rewrites any argument that starts with "/" into a Windows path, which
# would turn the cache path "/index.html" into "C:/Program Files/Git/index.html". This
# switches that off; it does nothing on macOS or Linux.
export MSYS_NO_PATHCONV=1

output() { terraform -chdir=infra output -raw "$1"; }
region=$(output region)
instance=$(output instance_id)
front_door=$(output front_door) # "cloudfront", or "server" while CloudFront is switched off
# "true" when the server keeps its own copy of the interface. Infrastructure last applied
# before this setting existed has not recorded it yet; an apply that changes nothing does.
if ! server_serves_site=$(output server_serves_site 2>/dev/null); then
  echo "Run 'terraform -chdir=infra apply' once first: it records a setting this script reads." >&2
  exit 1
fi

SECONDS_BETWEEN_CHECKS=5
CHECKS_BEFORE_GIVING_UP=240 # 20 minutes: indexing the labels on a small server takes a few

# Run a command on the server through Systems Manager (no SSH key, no open port), wait for
# it to finish, print what it wrote, and fail if it failed.
on_server() {
  local id status="Pending"
  id=$(aws ssm send-command --region "$region" --instance-ids "$instance" \
    --document-name AWS-RunShellScript --parameters "commands=[\"$1\"]" \
    --query Command.CommandId --output text)
  for _ in $(seq 1 "$CHECKS_BEFORE_GIVING_UP"); do
    sleep "$SECONDS_BETWEEN_CHECKS"
    # Right after sending, the server may not have picked the command up yet: that is "Pending".
    status=$(aws ssm get-command-invocation --region "$region" --command-id "$id" \
      --instance-id "$instance" --query Status --output text 2>/dev/null || echo Pending)
    case "$status" in
      Pending | InProgress | Delayed) ;;
      *) break ;;
    esac
  done
  aws ssm get-command-invocation --region "$region" --command-id "$id" --instance-id "$instance" \
    --query '[StandardOutputContent, StandardErrorContent]' --output text
  if [ "$status" != "Success" ]; then
    echo "The command on the server ended as: $status" >&2
    return 1
  fi
}

release_api() {
  local repository tag function
  repository=$(output image_repository)
  # Each image is also named by its commit, so the function runs exactly the one built here.
  tag=$(git rev-parse --short HEAD)
  if [ -n "$(git status --porcelain)" ]; then tag="$tag-modified"; fi
  echo "Building the API image $tag"
  docker build --platform linux/amd64 --tag "$repository:latest" --tag "$repository:$tag" backend
  aws ecr get-login-password --region "$region" \
    | docker login --username AWS --password-stdin "${repository%%/*}"
  docker push "$repository:latest"
  docker push "$repository:$tag"
  # The function exists once infra/function.tf has been applied.
  if function=$(output function_name 2>/dev/null); then
    echo "Pointing the function at $tag"
    aws lambda update-function-code --region "$region" --function-name "$function" \
      --image-uri "$repository:$tag" --query LastUpdateStatus --output text
    aws lambda wait function-updated --region "$region" --function-name "$function"
    # The first call to a new image took about 45 seconds, and later starts about 6. This
    # call takes the slow one, so no visitor does.
    echo "Starting the function once"
    ./run.sh call_function "$(output function_url)" /api/health
  fi
  echo "Restarting the API on the server"
  on_server "systemctl restart medinfo"
}

# Run a script from backend/scripts on this machine against the function's database. It signs in
# as the database's admin role, so the AWS identity here needs dsql:DbConnectAdmin.
as_the_function() {
  MEDINFO_DSQL_ENDPOINT=$(output dsql_endpoint) MEDINFO_DSQL_USER=admin \
    MEDINFO_LABEL_BUCKET=$(output label_bucket) AWS_REGION="$region" ./run.sh "$@"
}

# Index labels into the function's database and bucket. The embedding model runs here, and the
# downloads go to a scratch folder. Each copy of the function reads the new labels by itself.
function_labels() {
  local scratch
  scratch=$(mktemp -d)
  # Python on Windows needs the folder as a Windows path; cygpath only exists in Git Bash.
  if command -v cygpath >/dev/null; then scratch=$(cygpath --mixed "$scratch"); fi
  MEDINFO_DATA_DIR="$scratch" as_the_function fetch_labels "$@"
  rm -rf "$scratch"
}

release_site() {
  local bucket
  bucket=$(output site_bucket)
  echo "Building the interface"
  (cd frontend && npm ci --no-audit --no-fund && npm run build)
  # Files with a fingerprint in their name never change, so browsers may keep them for a year.
  aws s3 sync frontend/dist "s3://$bucket" --delete --exclude index.html \
    --cache-control "public,max-age=31536000,immutable"
  # index.html names those files, so it must always be fetched fresh.
  aws s3 cp frontend/dist/index.html "s3://$bucket/index.html" --cache-control "no-cache"
  # Both can apply at once, while DNS is being moved from the server to CloudFront or back.
  if [ "$front_door" = "cloudfront" ]; then
    aws cloudfront create-invalidation --distribution-id "$(output distribution_id)" \
      --paths "/index.html" "/" --query Invalidation.Status --output text
  fi
  if [ "$server_serves_site" = "true" ]; then
    # The server keeps its own copy of the interface: have it fetch this one.
    # --exact-timestamps matters. By default a download skips a file whose size has not
    # changed, and a new index.html is the same size as the old one (only the fingerprints
    # in it differ). The server then kept the old page, which named files just deleted.
    on_server "aws s3 sync s3://$bucket /opt/medinfo/site --delete --exact-timestamps --region $region"
  fi
  check_live_page
}

ATTEMPTS_TO_SEE_THE_NEW_PAGE=12 # five seconds apart: a CDN needs a moment to drop its old copy

# The release is only done when visitors get the page that was just built.
check_live_page() {
  local url
  url=$(output site_url)
  for _ in $(seq 1 "$ATTEMPTS_TO_SEE_THE_NEW_PAGE"); do
    if [ "$(curl --silent --fail "$url/")" = "$(cat frontend/dist/index.html)" ]; then
      echo "The live page is the one just built."
      return 0
    fi
    sleep 5
  done
  echo "The live page at $url is not the one just built. Visitors may see a blank page." >&2
  return 1
}

case "${1:-all}" in
  all) release_api; release_site ;;
  api) release_api ;;
  site) release_site ;;
  labels)
    # The running API keeps its search index in memory, so it is restarted to read the new labels.
    shift || true # what follows "labels" are the names of the labels wanted; none means all
    for name in "$@"; do
      # The names become part of a command run on the server, so only plain names pass.
      case "$name" in
        *[!a-z0-9-]*) echo "Not a label name: $name" >&2; exit 1 ;;
      esac
    done
    on_server "docker exec medinfo python scripts/fetch_labels.py $* && systemctl restart medinfo" ;;
  logs) on_server "docker logs --tail 60 medinfo 2>&1" ;;
  schema) as_the_function create_schema "$(output function_role_arn)" ;;
  function-labels) shift || true; function_labels "$@" ;;
  function-logs) aws logs tail "/aws/lambda/$(output function_name)" --region "$region" --since 30m ;;
  *) sed -n '2,11p' "$0" | sed 's/^# \{0,1\}//'; exit 1 ;;
esac
echo "Done: $(output site_url)"
