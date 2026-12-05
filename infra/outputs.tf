# What deploy.sh and the person setting up DNS need to know.

output "site_url" {
  value = "https://${var.site_domain}"
}

output "dns_records_before_the_site_exists" {
  description = "Add these at the DNS provider first: one proves the certificate, three let SES send mail."
  value       = concat([local.certificate_record], local.dkim_records)
}

output "front_door" {
  description = "What answers visitors: cloudfront, or the server itself."
  value       = var.use_cloudfront ? "cloudfront" : "server"
}

output "dns_record_for_the_site" {
  description = "Add this last: it points the address at CloudFront, or at the server when CloudFront is off."
  value = {
    name  = var.site_domain
    type  = var.use_cloudfront ? "CNAME" : "A"
    value = var.use_cloudfront ? aws_cloudfront_distribution.site[0].domain_name : aws_eip.api.public_ip
  }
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
