# What deploy.sh and the person setting up DNS need to know.

output "site_url" {
  value = "https://${var.site_domain}"
}

output "dns_records_before_the_site_exists" {
  description = "Add these at the DNS provider first: one proves the certificate, three let SES send mail."
  value       = concat([local.certificate_record], local.dkim_records)
}

output "dns_record_for_the_site" {
  description = "Add this last: it points the address at CloudFront."
  value = {
    name  = var.site_domain
    type  = "CNAME"
    value = aws_cloudfront_distribution.site.domain_name
  }
}

output "cloudfront_domain" {
  description = "CloudFront's own name for the site, for testing it before DNS points there."
  value       = aws_cloudfront_distribution.site.domain_name
}

output "image_repository" {
  value = aws_ecr_repository.api.repository_url
}

output "site_bucket" {
  value = aws_s3_bucket.site.bucket
}

output "distribution_id" {
  value = aws_cloudfront_distribution.site.id
}

output "region" {
  value = var.region
}

output "function_name" {
  value = aws_lambda_function.api.function_name
}

output "function_role_arn" {
  description = "The IAM role the function runs as. scripts/create_schema.py links the database role to it."
  value       = aws_iam_role.function.arn
}

output "function_url" {
  description = "The function's own address. It answers only requests signed by CloudFront or by an AWS identity allowed to call it."
  value       = aws_lambda_function_url.api.function_url
}

output "dsql_endpoint" {
  value = local.dsql_endpoint
}

output "label_bucket" {
  value = aws_s3_bucket.labels.bucket
}
