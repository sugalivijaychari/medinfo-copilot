#!/usr/bin/env bash
# Put the current code on AWS. Needs the AWS CLI, Docker and the infrastructure from infra/.
#   ./deploy.sh          build and release both the API and the interface
#   ./deploy.sh api      only the API: the Lambda function
#   ./deploy.sh site     only the interface
#   ./deploy.sh schema   create the function's tables and database role (once)
#   ./deploy.sh labels   download the public labels and index them into the function's database
#                        and bucket, from this machine (name some, as in "labels sprycel
#                        hydrea", to fetch only those)
#   ./deploy.sh logs     the function's logs from the last half hour
set -euo pipefail
cd "$(dirname "$0")"

# Git Bash on Windows rewrites any argument that starts with "/" into a Windows path, which
# would turn the cache path "/index.html" into "C:/Program Files/Git/index.html". This
# switches that off; it does nothing on macOS or Linux.
export MSYS_NO_PATHCONV=1

output() { terraform -chdir=infra output -raw "$1"; }
region=$(output region)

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
  # On a first set-up the function does not exist yet: it is created from this image, so the
  # image goes to the registry first (see docs/aws-deployment.md, step 4).
  if ! function=$(output function_name 2>/dev/null); then
    echo "The image is in the registry. Create the function next: terraform -chdir=infra apply"
    return 0
  fi
  echo "Pointing the function at $tag"
  aws lambda update-function-code --region "$region" --function-name "$function" \
    --image-uri "$repository:$tag" --query LastUpdateStatus --output text
  aws lambda wait function-updated --region "$region" --function-name "$function"
  # The first call to a new image took about 45 seconds, and later starts about 6. This
  # call takes the slow one, so no visitor does.
  echo "Starting the function once"
  ./run.sh call_function "$(output function_url)" /api/health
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
  aws cloudfront create-invalidation --distribution-id "$(output distribution_id)" \
    --paths "/index.html" "/" --query Invalidation.Status --output text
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
  schema) as_the_function create_schema "$(output function_role_arn)" ;;
  labels) shift || true; function_labels "$@" ;; # what follows "labels" names the labels wanted
  logs) aws logs tail "/aws/lambda/$(output function_name)" --region "$region" --since 30m ;;
  *) sed -n '2,10p' "$0" | sed 's/^# \{0,1\}//'; exit 1 ;;
esac
echo "Done: $(output site_url)"
