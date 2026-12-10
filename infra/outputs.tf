# What deploy.sh and the person setting up DNS need to know.

output "site_url" {
  value = "https://${var.site_domain}"
}

output "dns_records_before_the_site_exists" {
  description = "Add these at the DNS provider first: one proves the certificate, three let SES send mail."
  value       = concat([local.certificate_record], local.dkim_records)
}

output "front_door" {
  description = "What the site's DNS record should point at: cloudfront, or the server itself."
  value       = var.use_cloudfront ? "cloudfront" : "server"
}

output "server_serves_site" {
  description = "Whether the server keeps its own copy of the interface, which a release must then refresh."
  value       = local.server_serves_site
}

output "dns_record_for_the_site" {
  description = "Add this last: it points the address at CloudFront, or at the server when CloudFront is off."
  value = {
    name  = var.site_domain
    type  = var.use_cloudfront ? "CNAME" : "A"
    value = var.use_cloudfront ? aws_cloudfront_distribution.site[0].domain_name : aws_eip.api.public_ip
  }
}

output "cloudfront_domain" {
  description = "CloudFront's own name for the site, for testing it before DNS points there. Empty while CloudFront is off."
  value       = var.use_cloudfront ? aws_cloudfront_distribution.site[0].domain_name : ""
}

output "image_repository" {
  value = aws_ecr_repository.api.repository_url
}

output "site_bucket" {
  value = aws_s3_bucket.site.bucket
}

output "distribution_id" {
  description = "Empty while CloudFront is off."
  value       = var.use_cloudfront ? aws_cloudfront_distribution.site[0].id : ""
}

output "instance_id" {
  value = aws_instance.api.id
}

output "region" {
  value = var.region
}

output "api_origin" {
  description = "What answers /api/* now: server, or function."
  value       = var.api_origin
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
