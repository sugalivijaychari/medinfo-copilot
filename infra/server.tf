# The one server: an EC2 instance that runs the API container.

data "aws_vpc" "default" {
  default = true
}

data "aws_subnets" "default" {
  filter {
    name   = "vpc-id"
    values = [data.aws_vpc.default.id]
  }
  filter {
    name   = "default-for-az"
    values = ["true"]
  }
}

# The newest Amazon Linux 2023 image, looked up so it is never out of date.
data "aws_ssm_parameter" "amazon_linux" {
  name = "/aws/service/ami-amazon-linux-latest/al2023-ami-kernel-default-x86_64"
}

# The addresses CloudFront calls origins from. Only they may reach the API port.
data "aws_ec2_managed_prefix_list" "cloudfront" {
  name = "com.amazonaws.global.cloudfront.origin-facing"
}

resource "aws_security_group" "api" {
  name        = "${var.project}-api"
  description = "The API port, reachable from CloudFront only. No SSH: access is through Session Manager."
  vpc_id      = data.aws_vpc.default.id

  ingress {
    description     = "API from CloudFront"
    from_port       = 8000
    to_port         = 8000
    protocol        = "tcp"
    prefix_list_ids = [data.aws_ec2_managed_prefix_list.cloudfront.id]
  }

  egress {
    description = "Out to AWS services and the Anthropic API"
    from_port   = 0
    to_port     = 0
    protocol    = "-1"
    cidr_blocks = ["0.0.0.0/0"]
  }
}

locals {
  # The server answers visitors itself when it is told to, or when CloudFront is off and
  # nothing else would.
  server_serves_site = var.server_serves_site == null ? !var.use_cloudfront : var.server_serves_site
}

# Only while the server answers visitors itself: the two web ports, open to everyone.
# Port 80 is needed to obtain the certificate and to redirect to HTTPS.
resource "aws_security_group" "web" {
  count       = local.server_serves_site ? 1 : 0
  name        = "${var.project}-web"
  description = "HTTP and HTTPS from anyone, while the server answers visitors without CloudFront."
  vpc_id      = data.aws_vpc.default.id

  ingress {
    description = "HTTP: certificate checks and the redirect to HTTPS"
    from_port   = 80
    to_port     = 80
    protocol    = "tcp"
    cidr_blocks = ["0.0.0.0/0"]
  }

  ingress {
    description = "HTTPS from visitors"
    from_port   = 443
    to_port     = 443
    protocol    = "tcp"
    cidr_blocks = ["0.0.0.0/0"]
  }
}

locals {
  # A server that answers visitors itself fetches the built interface from the bucket.
  read_the_interface = [
    {
      Sid      = "ListTheBuiltInterface"
      Effect   = "Allow"
      Action   = "s3:ListBucket"
      Resource = aws_s3_bucket.site.arn
    },
    {
      Sid      = "ReadTheBuiltInterface"
      Effect   = "Allow"
      Action   = "s3:GetObject"
      Resource = "${aws_s3_bucket.site.arn}/*"
    },
  ]
}

# What the server itself is allowed to do: be managed without SSH, pull its image, read its
# two secrets and send mail from the site's domain. Nothing else.
resource "aws_iam_role" "api" {
  name = "${var.project}-api"
  assume_role_policy = jsonencode({
    Version = "2012-10-17"
    Statement = [{
      Effect    = "Allow"
      Principal = { Service = "ec2.amazonaws.com" }
      Action    = "sts:AssumeRole"
    }]
  })
}

resource "aws_iam_role_policy_attachment" "session_manager" {
  role       = aws_iam_role.api.name
  policy_arn = "arn:aws:iam::aws:policy/AmazonSSMManagedInstanceCore"
}

resource "aws_iam_role_policy" "api" {
  name = "${var.project}-api"
  role = aws_iam_role.api.id
  policy = jsonencode({
    Version = "2012-10-17"
    Statement = concat([
      {
        Sid      = "LogInToTheRegistry"
        Effect   = "Allow"
        Action   = "ecr:GetAuthorizationToken"
        Resource = "*"
      },
      {
        Sid      = "PullTheImage"
        Effect   = "Allow"
        Action   = ["ecr:BatchGetImage", "ecr:GetDownloadUrlForLayer", "ecr:BatchCheckLayerAvailability"]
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
    ], [for statement in local.read_the_interface : statement if local.server_serves_site])
  })
}

resource "aws_iam_instance_profile" "api" {
  name = "${var.project}-api"
  role = aws_iam_role.api.name
}

resource "aws_instance" "api" {
  ami                    = data.aws_ssm_parameter.amazon_linux.value
  instance_type          = var.instance_type
  subnet_id              = data.aws_subnets.default.ids[0]
  vpc_security_group_ids = concat([aws_security_group.api.id], aws_security_group.web[*].id)
  iam_instance_profile   = aws_iam_instance_profile.api.name

  user_data = templatefile("${path.module}/server-setup.sh.tftpl", {
    region                  = var.region
    registry                = split("/", aws_ecr_repository.api.repository_url)[0]
    image                   = "${aws_ecr_repository.api.repository_url}:latest"
    anthropic_key_parameter = var.anthropic_key_parameter
    secret_key_parameter    = aws_ssm_parameter.secret_key.name
    owner_email             = var.owner_email
    email_from              = local.email_from
    public_url              = "https://${var.site_domain}"
    serve_site              = local.server_serves_site
    site_domain             = var.site_domain
    site_bucket             = aws_s3_bucket.site.bucket
  })
  user_data_replace_on_change = true

  # Version 2 of the metadata service only. The hop limit of 2 lets the container, one
  # network hop further in, obtain the role's credentials to send mail.
  metadata_options {
    http_tokens                 = "required"
    http_put_response_hop_limit = 2
  }

  # The database, the label PDFs and the search index live on this disk.
  root_block_device {
    volume_type = "gp3"
    volume_size = 20
    encrypted   = true
  }

  tags = {
    Name = "${var.project}-api"
  }

  lifecycle {
    ignore_changes = [ami] # a newer image must not replace the server and its data unasked

    # Something has to answer visitors. This refuses a plan that would leave nothing doing so.
    precondition {
      condition     = var.use_cloudfront || local.server_serves_site
      error_message = "With use_cloudfront = false, server_serves_site cannot also be false: nothing would answer visitors."
    }
  }
}

# A fixed address, so the name CloudFront calls stays the same across restarts.
resource "aws_eip" "api" {
  instance = aws_instance.api.id
  domain   = "vpc"
}
