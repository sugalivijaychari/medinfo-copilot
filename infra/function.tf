# The API as an AWS Lambda function: the same container image the server runs, started only
# when a request comes in. CloudFront reaches it through a function URL that nothing else may
# call. Its tables live in Aurora DSQL and its label PDFs in a private S3 bucket, because a
# function keeps nothing on disk between requests. See docs/aws-deployment.md.

# The database: Aurora DSQL, a serverless PostgreSQL-compatible service with no server to run.
# Deletion protection keeps a stray `terraform destroy` from taking the data with it.
resource "aws_dsql_cluster" "api" {
  deletion_protection_enabled = true

  tags = {
    Name = var.project
  }
}

locals {
  # DSQL gives each cluster this public address. The function signs in with its IAM role.
  dsql_endpoint = "${aws_dsql_cluster.api.identifier}.dsql.${var.region}.on.aws"
  # The database role the function signs in as; scripts/create_schema.py creates it.
  dsql_user     = "medinfo_api"
  function_name = "${var.project}-api"
}

# The label PDFs, and the uploads on their way in. Private: the function reads it, and a
# browser may only post one file at a time with a form the function signs.
resource "aws_s3_bucket" "labels" {
  bucket = "${var.project}-labels-${data.aws_caller_identity.current.account_id}"
}

resource "aws_s3_bucket_public_access_block" "labels" {
  bucket                  = aws_s3_bucket.labels.id
  block_public_acls       = true
  block_public_policy     = true
  ignore_public_acls      = true
  restrict_public_buckets = true
}

# Browsers on the site post label files straight to the bucket.
resource "aws_s3_bucket_cors_configuration" "labels" {
  bucket = aws_s3_bucket.labels.id

  cors_rule {
    allowed_methods = ["POST"]
    allowed_origins = ["https://${var.site_domain}"]
    allowed_headers = ["*"]
    max_age_seconds = 3600
  }
}

# An upload is moved out of uploads/ when its label is added. One never added is cleared here.
resource "aws_s3_bucket_lifecycle_configuration" "labels" {
  bucket = aws_s3_bucket.labels.id

  rule {
    id     = "clear-uploads-never-added"
    status = "Enabled"

    filter {
      prefix = "uploads/"
    }

    expiration {
      days = 1
    }
  }
}

# What the function may do: write its logs, pull its image, read its two secrets, send mail
# from the site's domain, sign in to its database, and keep files in the labels bucket.
resource "aws_iam_role" "function" {
  name = "${var.project}-function"
  assume_role_policy = jsonencode({
    Version = "2012-10-17"
    Statement = [{
      Effect    = "Allow"
      Principal = { Service = "lambda.amazonaws.com" }
      Action    = "sts:AssumeRole"
    }]
  })
}

resource "aws_iam_role_policy" "function" {
  name = "${var.project}-function"
  role = aws_iam_role.function.id
  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [
      {
        Sid      = "WriteItsLogs"
        Effect   = "Allow"
        Action   = ["logs:CreateLogStream", "logs:PutLogEvents"]
        Resource = "${aws_cloudwatch_log_group.function.arn}:*"
      },
      {
        Sid      = "PullTheImage"
        Effect   = "Allow"
        Action   = ["ecr:BatchGetImage", "ecr:GetDownloadUrlForLayer"]
        Resource = aws_ecr_repository.api.arn
      },
      {
        Sid      = "ReadItsSecrets"
        Effect   = "Allow"
        Action   = "ssm:GetParameter"
        Resource = [aws_ssm_parameter.secret_key.arn, data.aws_ssm_parameter.anthropic_key.arn]
      },
      {
        Sid      = "SendMail"
        Effect   = "Allow"
        Action   = "ses:SendEmail"
        Resource = "*"
      },
      {
        Sid      = "SignInToItsDatabase"
        Effect   = "Allow"
        Action   = "dsql:DbConnect"
        Resource = aws_dsql_cluster.api.arn
      },
      {
        Sid      = "KeepLabelFiles"
        Effect   = "Allow"
        Action   = ["s3:GetObject", "s3:PutObject", "s3:DeleteObject"]
        Resource = ["${aws_s3_bucket.labels.arn}/labels/*", "${aws_s3_bucket.labels.arn}/uploads/*"]
      },
    ]
  })
}

# Made here rather than by Lambda, so the logs are kept for a month instead of forever.
resource "aws_cloudwatch_log_group" "function" {
  name              = "/aws/lambda/${local.function_name}"
  retention_in_days = 30
}

resource "aws_lambda_function" "api" {
  function_name = local.function_name
  role          = aws_iam_role.function.arn
  package_type  = "Image"
  # deploy.sh pushes the image first and points the function at each new release.
  image_uri     = "${aws_ecr_repository.api.repository_url}:latest"
  architectures = ["x86_64"] # the image is built for linux/amd64
  # Lambda gives CPU in proportion to memory: 1,769 MB is one vCPU. More means a faster start-up,
  # which loads the embedding model and the search index. 3,008 MB is the most this account
  # accepts today: CreateFunction refused more, although Lambda's documented limit is 10,240 MB.
  memory_size = 3008
  timeout     = 900 # adding a long label can take minutes; 15 minutes is Lambda's most

  environment {
    variables = {
      MEDINFO_DATA_DIR       = "/tmp/medinfo" # the only place a function may write
      MEDINFO_PARAMETERS     = "ANTHROPIC_API_KEY=${var.anthropic_key_parameter},MEDINFO_SECRET_KEY=${aws_ssm_parameter.secret_key.name}"
      MEDINFO_OWNER_EMAIL    = var.owner_email
      MEDINFO_EMAIL_DELIVERY = "ses"
      MEDINFO_EMAIL_FROM     = local.email_from
      MEDINFO_PUBLIC_URL     = "https://${var.site_domain}"
      MEDINFO_DSQL_ENDPOINT  = local.dsql_endpoint
      MEDINFO_DSQL_USER      = local.dsql_user
      MEDINFO_LABEL_BUCKET   = aws_s3_bucket.labels.bucket
      # The Lambda Web Adapter streams each reply as it is written; the function URL must match.
      AWS_LWA_INVOKE_MODE = "response_stream"
      # Start-up may take longer than Lambda's 10-second limit for it. With this, the adapter
      # hands over after about 9.8 seconds and lets the first request wait for the rest.
      AWS_LWA_ASYNC_INIT = "true"
    }
  }

  logging_config {
    log_format = "Text"
    log_group  = aws_cloudwatch_log_group.function.name
  }

  lifecycle {
    ignore_changes = [image_uri] # releases change it, not Terraform
  }
}

# The function's own HTTPS address. AWS_IAM: only a caller with a signed request gets in,
# which here means CloudFront, through the origin access control below.
resource "aws_lambda_function_url" "api" {
  function_name      = aws_lambda_function.api.function_name
  authorization_type = "AWS_IAM"
  invoke_mode        = "RESPONSE_STREAM" # a reply streams; up to 200 MB instead of 6 MB

  lifecycle {
    precondition {
      condition     = var.api_origin == "server" || var.use_cloudfront
      error_message = "api_origin = \"function\" needs use_cloudfront = true: only CloudFront may call the function URL."
    }
  }
}

resource "aws_cloudfront_origin_access_control" "api" {
  name                              = "${var.project}-api"
  origin_access_control_origin_type = "lambda"
  signing_behavior                  = "always"
  signing_protocol                  = "sigv4"
}

# CloudFront needs both permissions to call a function URL, each for this distribution only.
resource "aws_lambda_permission" "cloudfront_calls_the_url" {
  count         = var.use_cloudfront ? 1 : 0
  statement_id  = "CloudFrontCallsTheFunctionUrl"
  action        = "lambda:InvokeFunctionUrl"
  function_name = aws_lambda_function.api.function_name
  principal     = "cloudfront.amazonaws.com"
  source_arn    = aws_cloudfront_distribution.site[0].arn
}

resource "aws_lambda_permission" "cloudfront_invokes" {
  count         = var.use_cloudfront ? 1 : 0
  statement_id  = "CloudFrontInvokesTheFunction"
  action        = "lambda:InvokeFunction"
  function_name = aws_lambda_function.api.function_name
  principal     = "cloudfront.amazonaws.com"
  source_arn    = aws_cloudfront_distribution.site[0].arn
}

locals {
  # CloudFront wants the host alone: no https:// and no trailing slash.
  function_url_host = trimsuffix(trimprefix(aws_lambda_function_url.api.function_url, "https://"), "/")
}
