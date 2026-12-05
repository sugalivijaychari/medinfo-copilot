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
    Statement = [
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
    ]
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
  vpc_security_group_ids = [aws_security_group.api.id]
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
  }
}

# A fixed address, so the name CloudFront calls stays the same across restarts.
resource "aws_eip" "api" {
  instance = aws_instance.api.id
  domain   = "vpc"
}
