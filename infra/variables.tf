# The values that differ per person. Set them in terraform.tfvars (never committed).

variable "project" {
  description = "Short name used to label every resource."
  type        = string
  default     = "medinfo"
}

variable "region" {
  description = "AWS region. CloudFront certificates must be in us-east-1."
  type        = string
  default     = "us-east-1"

  validation {
    condition     = var.region == "us-east-1"
    error_message = "This configuration keeps everything in us-east-1, where CloudFront certificates must live."
  }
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
