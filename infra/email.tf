# Sending email with Amazon SES from the site's own subdomain.

resource "aws_sesv2_email_identity" "site" {
  email_identity = var.site_domain

  dkim_signing_attributes {
    next_signing_key_length = "RSA_2048_BIT"
  }
}

# While the account is in the SES sandbox it may only send to verified addresses. Verifying
# the owner's address lets approval requests arrive from day one. AWS emails a link to it.
resource "aws_sesv2_email_identity" "owner" {
  email_identity = var.owner_email
}

locals {
  email_from = "MedInfo Copilot <no-reply@${var.site_domain}>"

  # The three CNAME records that prove the domain may send mail (DKIM).
  dkim_records = [
    for token in aws_sesv2_email_identity.site.dkim_signing_attributes[0].tokens : {
      name  = "${token}._domainkey.${var.site_domain}"
      type  = "CNAME"
      value = "${token}.dkim.amazonses.com"
    }
  ]
}
