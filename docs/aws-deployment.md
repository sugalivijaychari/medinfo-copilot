# Deploying to AWS

This puts MedInfo Copilot at an address such as `https://medinfo.example.com`. Everything
AWS needs is described in `infra/` (Terraform), so one command creates it and one removes it.

## What gets built

```
visitor ──HTTPS──► CloudFront ──┬── everything else ──► S3 bucket (the built interface)
                                └── /api/* ───────────► Lambda function URL (the API image)
                                                           ├── tables in Aurora DSQL
                                                           ├── label PDFs in a private S3 bucket
                                                           ├── secrets from Parameter Store
                                                           ├── email through SES
                                                           └── calls the Anthropic API
```

| AWS service | What it does here |
|---|---|
| **CloudFront** | The one public address. Serves the interface, forwards `/api/*` to the function, provides HTTPS. |
| **S3 (site bucket)** | Holds the interface's built files. Private: only CloudFront can read it. |
| **Lambda** | Runs the API image when a request arrives, and nothing in between. The Lambda Web Adapter in the image passes each request to the web server inside it and streams the reply. |
| **Function URL** | The function's own HTTPS address. Only requests signed by CloudFront get in (origin access control), so every request that sends a body also sends the body's SHA-256 in `x-amz-content-sha256`; the interface does this. |
| **Aurora DSQL** | A serverless PostgreSQL-compatible database for the tables. The function signs in with its IAM role, so there is no password. |
| **S3 (labels bucket)** | The label PDFs, and uploads on their way in. A request to Lambda carries at most 6 MB, so a browser posts a label file straight to the bucket with a form the API signs. |
| **ECR** | Stores the API's image. |
| **ACM** | The free HTTPS certificate for the address. |
| **SES** | Sends the verification codes and the approval emails. |
| **SSM Parameter Store** | Keeps the Anthropic key and the signing secret, encrypted. |
| **CloudWatch Logs** | The function's logs, kept 30 days. |
| **IAM** | The function's role: write its logs, pull its image, read its two secrets, send mail, sign in to its database and keep label files. Nothing else. |

**Region.** Everything lives in one region, set by `region` in `infra/variables.tf`. The
default is Mumbai (`ap-south-1`). The one exception is the HTTPS certificate: CloudFront is a
global service and only accepts certificates issued in `us-east-1`, so Terraform creates
that single item there. Nothing has to be done by hand for it.

**Cost.** Lambda and Aurora DSQL charge only for what is used, and both have a monthly free
tier: 1 million requests and 400,000 GB-seconds for Lambda, 100,000 DPUs and 1 GB of storage
for DSQL. On 9 and 10 December 2026, the move to Lambda and a full test of the site used 881
GB-seconds and 1,559 DPUs, well inside both. CloudFront's free tier covers this traffic too.
What is left is cents a month, mostly the stored images (ECR charges $0.10 per GB-month in
Mumbai). See "Stop paying" below to remove everything.

## Before you start

1. **An AWS account**, and inside it an IAM user for yourself with the `AdministratorAccess`
   policy and an access key. Do not use the root account's keys.
2. **Tools** (each command works in Git Bash):

   ```sh
   winget install -e --id Amazon.AWSCLI
   winget install -e --id Hashicorp.Terraform
   ```

   Docker Desktop must be running. Open a new Git Bash window afterwards and check:

   ```sh
   aws --version && terraform version && docker info --format '{{.ServerVersion}}'
   ```

3. **Sign the AWS CLI in.** It asks for the access key, the secret key and a region; give
   `ap-south-1` (the same region as `region` in `infra/variables.tf`).

   ```sh
   aws configure
   aws sts get-caller-identity     # prints your account number when it worked
   ```

4. **A spending alarm.** In the AWS console open Billing → Budgets → Create budget → "Monthly
   cost budget", for example $5 with an email alert. Do this before creating anything.

## Step 1: store the Anthropic key

The key goes straight into Parameter Store, encrypted. It never enters Terraform or git.
The first command asks for the key without showing it or saving it in the shell's history:
paste it and press Enter.

```sh
read -rs -p "Anthropic key: " ANTHROPIC_KEY
MSYS_NO_PATHCONV=1 aws ssm put-parameter --region ap-south-1 \
  --name /medinfo/anthropic-api-key --type SecureString --value "$ANTHROPIC_KEY"
unset ANTHROPIC_KEY
```

`MSYS_NO_PATHCONV=1` matters in Git Bash on Windows, which otherwise rewrites a name that
starts with `/` into a Windows path and stores the key under the wrong name. Check it:

```sh
MSYS_NO_PATHCONV=1 aws ssm describe-parameters --region ap-south-1 \
  --query "Parameters[].Name" --output text      # prints /medinfo/anthropic-api-key
```

The region must be the one the function runs in, because the function reads the key from
its own region.

## Step 2: say what to build

```sh
cd infra
cp terraform.tfvars.example terraform.tfvars
```

Edit `terraform.tfvars`: set `site_domain` (for example `medinfo.vijay.one`) and
`owner_email`. If the domain's DNS is hosted in Route 53, also set `route53_zone_id` and
skip the two "add DNS records" steps below, because Terraform then creates the records itself.

```sh
terraform init
```

## Step 3: create the certificate and the email identity, then add their DNS records

AWS must see four DNS records before it will issue the certificate and send mail. Create
just those two things first:

```sh
terraform apply -target=aws_acm_certificate.site -target=aws_sesv2_email_identity.site
terraform output dns_records_before_the_site_exists
```

At the company that hosts the domain's DNS, add each record exactly as printed: four `CNAME`
records. Many DNS panels add the domain to the name for you; if so, enter the name without
the trailing `.vijay.one`. Only the `medinfo` subdomain is touched, so other subdomains
(a portfolio, for example) are unaffected.

AWS also emails `owner_email` a link titled "Email Address Verification Request" in step 4.
Click it.

## Step 4: create everything else

The function is made from the API's image, so the image must be in the registry before the
function can be created. Create the registry, put the image in it, then create the rest:

```sh
terraform apply -target=aws_ecr_repository.api
cd .. && ./deploy.sh api && cd infra   # builds the image and pushes it; no function yet
terraform apply
```

The last apply waits at `aws_acm_certificate_validation` until the DNS record from step 3 is
visible, usually a few minutes. Most of the rest of its time is CloudFront.

```sh
terraform output dns_record_for_the_site
```

Add that last `CNAME` at the DNS host: it points the address at CloudFront.

## Step 5: release the code, create the tables and load the labels

From the repository root:

```sh
./deploy.sh            # the API image and the interface
./deploy.sh schema     # the tables, and the database role the function signs in as (once)
./deploy.sh labels     # downloads the public labels and indexes them into the database
./deploy.sh logs       # the function's start-up, and any error
```

`./deploy.sh labels` runs on this machine, signed in to AWS as you, and takes a few minutes
because the embedding model runs here. Each copy of the function reads the new labels by
itself.

The function's URL only answers signed requests. This script signs them as you, which is a
way to check the API before any visitor reaches it:

```sh
./run.sh call_function "$(terraform -chdir=infra output -raw function_url)" /api/health
```

`documents` in the reply counts the labels. Measured in December 2026: the first call to a new
image took 41 to 48 seconds, later starts after a quiet spell took 5 to 7 seconds, and calls
to a running copy took under a second. `./deploy.sh api` makes that first slow call itself.

Open the address. The landing page should appear.

## Step 6: let SES email people other than you

A new AWS account's SES is in a "sandbox": it only sends to addresses you verified. So at
this point the owner sign-in works (codes go to `owner_email`), but a visitor's code would
not be delivered.

The sandbox is per region, so first set the region selector at the top right of the console
to the region the function runs in (Mumbai by default).

In the console open **Amazon SES → Account dashboard → Request production access**. Choose
"Transactional", give the site address, and describe the use plainly: one-time verification
codes and access notifications for a demo, a few dozen emails a day, only to people who typed
their own address. Approval usually takes about a day.

Until it is granted, verify a specific visitor's address by hand so they can receive mail:

```sh
aws sesv2 create-email-identity --region ap-south-1 --email-identity someone@example.com
```

They get an AWS email with a link to click first.

## If AWS has not verified the account for CloudFront

A brand-new AWS account is often refused at step 4 with:

```
AccessDenied: Your account must be verified before you can add new CloudFront resources.
```

Only AWS Support can lift that. Open a case in the Support Center under **Account and
billing**, paste the error with its request id, and say what the distribution is for. It can
take a day or more. Until then the site cannot be reached: the function URL answers only
CloudFront.

## Day to day

| To do this | Run |
|---|---|
| Release a code change | `./deploy.sh` (or `./deploy.sh api` / `./deploy.sh site`) |
| See what the API is doing | `./deploy.sh logs`: the function's logs from the last half hour |
| Refresh the labels | `./deploy.sh labels`, or `./deploy.sh labels sprycel hydrea` for some of them |
| Call the API directly | `./run.sh call_function "$(terraform -chdir=infra output -raw function_url)" /api/health` |
| Stop paying | See below |

Signing in as the owner: use the access form with `owner_email`. The code arrives by email
and you are let in at once, with no question limit and with the right to remove labels.

**Stop paying.** Two things guard the data against a stray `terraform destroy`: the
database's deletion protection, and a labels bucket that must be empty before it can be
deleted. To remove everything on purpose, and the data with it:

1. Set `deletion_protection_enabled = false` in `infra/function.tf` and run
   `terraform -chdir=infra apply`.
2. Empty the labels bucket:
   `aws s3 rm "s3://$(terraform -chdir=infra output -raw label_bucket)" --recursive`
3. Run `terraform -chdir=infra destroy`.

## If something is wrong

| What you see | Likely cause |
|---|---|
| "Your account must be verified before you can add new CloudFront resources" | A new account. See "If AWS has not verified the account for CloudFront" above. |
| `terraform apply` waits a long time at certificate validation | The certificate's `CNAME` is missing or has the domain twice in its name. |
| `terraform apply` cannot create the function because the image is missing | The image was not pushed yet. Run `./deploy.sh api` as in step 4, then apply again. |
| The page loads but the form says the service is not reachable | The API is not answering. `./deploy.sh logs` shows why. The first call to a new image takes up to about 45 seconds. |
| "Email address is not verified" in the logs | SES is still in the sandbox and the recipient is not verified (step 6). |
| A blank white page after `./deploy.sh site` | The page being served names files from an older build. `./deploy.sh site` ends by comparing the live page with the one just built and fails if they differ; run it again and read what it prints. |
| An approved visitor is asked to sign in again | They opened the site in a different browser than the one they asked from. The access lives in a cookie. |
| An answer stops mid-way | The connection dropped. Ask again. A model that thinks for a long time is not the cause: while it does, the API sends a comment line well within CloudFront's 60-second limit for a silent connection. |
| Every POST answers 403 with a signature error | The request did not carry `x-amz-content-sha256`, or carried the hash of another body. The interface adds it in `frontend/src/send.ts`; anything else that posts must too. |
| `./deploy.sh labels` stops with an error from the database about too many rows | Aurora DSQL changes at most 3,000 rows in one transaction, and a label is stored in one. The largest label today has 378 passages. |

## Before Lambda

Until December 2026 the API ran on one EC2 server (`t3.small`), with its database and labels
on the server's disk. It cost about $0.72 a day and ran all month for a few hundred requests a
day. The move to Lambda and Aurora DSQL came first, with CloudFront able to send `/api/*` to
either; once the function had been checked on the live site, the server was removed. Git
history has the server's set-up and the steps of the move.

## What I would add for real use

Alarms on the function's errors and on the database's DPUs, scheduled backups of the
database, a web application firewall in front of the form, and a deployment pipeline that
runs from GitHub instead of a laptop.
