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

output "image_repository" {
  value = aws_ecr_repository.api.repository_url
}

output "site_bucket" {
  value = aws_s3_bucket.site.bucket
}

output "distribution_id" {
  value = aws_cloudfront_distribution.site.id
}

output "instance_id" {
  value = aws_instance.api.id
}

output "region" {
  value = var.region
}
