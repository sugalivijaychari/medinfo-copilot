# Deploying to AWS

This puts MedInfo Copilot at an address such as `https://medinfo.example.com`. Everything
AWS needs is described in `infra/` (Terraform), so one command creates it and one removes it.

## What gets built

```
visitor ──HTTPS──► CloudFront ──┬── everything else ──► S3 bucket (the built interface)
                                └── /api/* ───────────► EC2 server (the API in Docker)
                                                           ├── reads its secrets from Parameter Store
                                                           ├── sends email through SES
                                                           └── calls the Anthropic API
```

| AWS service | What it does here |
|---|---|
| **CloudFront** | The one public address. Serves the interface, forwards `/api/*` to the server, provides HTTPS. |
| **S3** | Holds the interface's built files. Private: only CloudFront can read it. |
| **EC2** | One small server (`t3.small`) running the API container. Its disk holds the database and labels. |
| **ECR** | Stores the API's Docker image. |
| **ACM** | The free HTTPS certificate for the address. |
| **SES** | Sends the verification codes and the approval emails. |
| **SSM Parameter Store** | Keeps the Anthropic key and the signing secret, encrypted. |
| **SSM Session Manager** | How commands reach the server. There is no SSH key and no open SSH port. |
| **IAM** | The server's role: pull its image, read its two secrets, send mail. Nothing else. |

**Region.** Everything lives in one region, set by `region` in `infra/variables.tf`. The
default is Mumbai (`ap-south-1`). The one exception is the HTTPS certificate: CloudFront is a
global service and only accepts certificates issued in `us-east-1`, so Terraform creates
that single item there. Nothing has to be done by hand for it.

Cost while it runs: roughly $15 to $20 a month, almost all of it the server. `terraform destroy`
stops every charge.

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
   cost budget", for example $25 with an email alert. Do this before creating anything.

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

The region must be the one the server runs in, because the server reads the key from its
own region.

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

```sh
terraform apply
```

It waits at `aws_acm_certificate_validation` until the DNS record from step 3 is visible,
usually a few minutes. The whole run takes about ten minutes, most of it CloudFront.

```sh
terraform output dns_record_for_the_site
```

Add that last `CNAME` at the DNS host: it points the address at CloudFront.

## Step 5: release the code

From the repository root:

```sh
./deploy.sh            # builds the API image and the interface and puts both on AWS
./deploy.sh labels     # downloads the public labels on the server and indexes them
./deploy.sh logs       # the API's last lines, to see it start
```

Open the address. The landing page should appear.

## Step 6: let SES email people other than you

A new AWS account's SES is in a "sandbox": it only sends to addresses you verified. So at
this point the owner sign-in works (codes go to `owner_email`), but a visitor's code would
not be delivered.

The sandbox is per region, so first set the region selector at the top right of the console
to the region the server runs in (Mumbai by default).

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
take a day or more.

The site does not have to wait. With one setting the server answers visitors itself:

```
visitor ──HTTPS──► EC2 server ──┬── Caddy: HTTPS certificate, the built interface
                                └── /api/* ──► the API container
```

Caddy is a small web server that obtains and renews a free certificate from Let's Encrypt on
its own. The interface is still released to the S3 bucket; the server copies it from there.

1. Add this line to `infra/terraform.tfvars`:

   ```
   use_cloudfront = false
   ```

2. Apply. This replaces the server and opens ports 80 and 443 to it.

   ```sh
   terraform -chdir=infra apply
   terraform -chdir=infra output dns_record_for_the_site
   ```

3. The record printed is now an `A` record with the server's fixed IP address. Add it at the
   DNS host. The certificate is issued a minute or two after the record is visible.
4. Release the code and the labels as in step 5 (`./deploy.sh`, then `./deploy.sh labels`).

### Moving to CloudFront once AWS has verified the account

Turning `use_cloudfront` back on by itself replaces the server, and the new server's disk
starts empty: labels, access requests, chats and cases are gone, and the site is down while
it happens. The move below avoids that. CloudFront is brought up beside the server that is
already serving, tested, and only then given the traffic. The way back is one DNS record.

1. In `infra/terraform.tfvars`, turn CloudFront on and keep the server serving:

   ```
   use_cloudfront     = true
   server_serves_site = true
   ```

2. Apply. The plan must say **2 to add, 0 to change, 0 to destroy**: the distribution and
   the bucket's permission. If it wants to replace `aws_instance.api`, stop and do not approve.

   ```sh
   terraform -chdir=infra apply
   terraform -chdir=infra output dns_record_for_the_site
   ```

3. Test CloudFront before any visitor is sent to it. This connects to CloudFront but asks
   for the site by its own name, which is exactly what a browser will do after the DNS change:

   ```sh
   curl --connect-to "::$(terraform -chdir=infra output -raw cloudfront_domain):443" \
     https://medinfo.example.com/api/health
   ```

   The page, a sign-in and one streamed answer are worth checking the same way.

4. At the DNS host, delete the `A` record for the site and add the `CNAME` printed in
   step 2. Resolvers that still hold the old record keep reaching the server, which is still
   serving, so nobody sees an error while the change spreads.

5. To go back at any point: delete the `CNAME` and add the `A` record again.

While both are on, `./deploy.sh` refreshes both: it clears CloudFront's copy of the page and
has the server fetch the new one.

**Tidying up afterwards** is optional and does replace the server: remove
`server_serves_site` from `terraform.tfvars` and apply. The server then stops answering
visitors itself and ports 80 and 443 close, leaving CloudFront as the only way in. Its disk
starts empty, so run `./deploy.sh` and `./deploy.sh labels` afterwards, and do it when
nobody is using the site.

## Day to day

| To do this | Run |
|---|---|
| Release a code change | `./deploy.sh` (or `./deploy.sh api` / `./deploy.sh site`) |
| See what the API is doing | `./deploy.sh logs` |
| Refresh the labels | `./deploy.sh labels`, or `./deploy.sh labels sprycel hydrea` for some of them |
| Open a shell on the server | `aws ssm start-session --target "$(terraform -chdir=infra output -raw instance_id)"` |
| Stop paying | `terraform -chdir=infra destroy` |

Signing in as the owner: use the access form with `owner_email`. The code arrives by email
and you are let in at once, with no question limit and with the right to remove labels.

## If something is wrong

| What you see | Likely cause |
|---|---|
| "Your account must be verified before you can add new CloudFront resources" | A new account. See "If AWS has not verified the account for CloudFront" above. |
| `terraform apply` waits a long time at certificate validation | The certificate's `CNAME` is missing or has the domain twice in its name. |
| The page loads but the form says the service is not reachable | The API is not up yet. `./deploy.sh logs` shows why. The first start pulls the image and takes a minute. |
| "Email address is not verified" in the logs | SES is still in the sandbox and the recipient is not verified (step 6). |
| A blank white page after `./deploy.sh site` | The page being served names files from an older build. `./deploy.sh site` now ends by comparing the live page with the one just built and fails if they differ; run it again and read what it prints. |
| An approved visitor is asked to sign in again | They opened the site in a different browser than the one they asked from. The access lives in a cookie. |
| An answer stops mid-way | The API restarted while it was answering, as it does during `./deploy.sh api` and `./deploy.sh labels`, or the network dropped. Ask again. A model that thinks for a long time is not the cause: while it does, the API sends a comment line well within CloudFront's 60-second limit for a silent connection. |

## What I would add for real use

A load balancer and a second server in another zone, a managed database instead of a file on
one disk, automatic backups, a web application firewall in front of the form, and a
deployment pipeline that runs from GitHub instead of a laptop.
