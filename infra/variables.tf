# The values that differ per person. Set them in terraform.tfvars (never committed).

variable "project" {
  description = "Short name used to label every resource."
  type        = string
  default     = "medinfo"
}

variable "region" {
  description = "AWS region for the server, storage, secrets and email. The default is Mumbai. Only the CloudFront certificate lives elsewhere (us-east-1), which versions.tf takes care of."
  type        = string
  default     = "ap-south-1"
}

variable "site_domain" {
  description = "The address visitors use, for example medinfo.example.com."
  type        = string
}

variable "owner_email" {
  description = "Where access requests are sent. This address signs in as the owner."
  type        = string
}

variable "anthropic_key_parameter" {
  description = "Name of the SSM SecureString parameter that holds the Anthropic API key. Created by hand, so the key never enters Terraform's state."
  type        = string
  default     = "/medinfo/anthropic-api-key"
}

variable "instance_type" {
  description = "EC2 size. The API with its embedding model needs about 1.5 GB of memory."
  type        = string
  default     = "t3.small"
}

variable "route53_zone_id" {
  description = "Hosted zone of the parent domain if its DNS is in Route 53. Leave empty when DNS is managed elsewhere; the records to add are then printed as outputs."
  type        = string
  default     = ""
}

variable "use_cloudfront" {
  description = "true: CloudFront in front of S3 and the server, the intended setup. false: the server answers visitors itself, with its own HTTPS certificate. That is for a new AWS account that has not yet been verified for CloudFront; set it back to true once it has."
  type        = bool
  default     = true
}

variable "server_serves_site" {
  description = "Whether the server also answers visitors itself: its own HTTPS certificate, ports 80 and 443 open, the built interface on its disk. Left unset it follows use_cloudfront (on when CloudFront is off, off when it is on). Set it to true together with use_cloudfront = true to bring CloudFront up beside a server that is already serving. DNS can then be moved to CloudFront, and back, without replacing the server."
  type        = bool
  default     = null
}

variable "api_origin" {
  description = "Where CloudFront sends /api/*: \"server\", the EC2 instance, or \"function\", the Lambda function in function.tf. Move to function once the function has been checked; moving back is the way to roll back. Needs use_cloudfront = true."
  type        = string
  default     = "server"

  validation {
    condition     = contains(["server", "function"], var.api_origin)
    error_message = "api_origin is either \"server\" or \"function\"."
  }
}
