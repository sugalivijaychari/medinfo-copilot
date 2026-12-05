# DNS records. When the parent domain is hosted in Route 53 (route53_zone_id is set), they
# are created here. Otherwise nothing is created and outputs.tf prints what to add by hand.

locals {
  manage_dns = var.route53_zone_id != ""

  certificate_record = one([
    for option in aws_acm_certificate.site.domain_validation_options : {
      name  = trimsuffix(option.resource_record_name, ".")
      type  = option.resource_record_type
      value = trimsuffix(option.resource_record_value, ".")
    }
  ])
}

resource "aws_route53_record" "certificate" {
  count   = local.manage_dns ? 1 : 0
  zone_id = var.route53_zone_id
  name    = local.certificate_record.name
  type    = local.certificate_record.type
  records = [local.certificate_record.value]
  ttl     = 300
}

resource "aws_route53_record" "dkim" {
  count   = local.manage_dns ? 3 : 0 # SES always issues three DKIM tokens
  zone_id = var.route53_zone_id
  name    = local.dkim_records[count.index].name
  type    = "CNAME"
  records = [local.dkim_records[count.index].value]
  ttl     = 300
}

resource "aws_route53_record" "site" {
  count   = local.manage_dns && var.use_cloudfront ? 1 : 0
  zone_id = var.route53_zone_id
  name    = var.site_domain
  type    = "A"

  alias {
    name                   = aws_cloudfront_distribution.site[0].domain_name
    zone_id                = aws_cloudfront_distribution.site[0].hosted_zone_id
    evaluate_target_health = false
  }
}

# Without CloudFront the address points straight at the server's fixed IP.
resource "aws_route53_record" "site_on_server" {
  count   = local.manage_dns && !var.use_cloudfront ? 1 : 0
  zone_id = var.route53_zone_id
  name    = var.site_domain
  type    = "A"
  records = [aws_eip.api.public_ip]
  ttl     = 300
}
