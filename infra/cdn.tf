# The front door: CloudFront serves the interface from S3 and passes /api/* to the Lambda
# function, all under one HTTPS address.

# CloudFront only accepts certificates issued in us-east-1, so these two use that provider.
resource "aws_acm_certificate" "site" {
  provider          = aws.us_east_1
  domain_name       = var.site_domain
  validation_method = "DNS"

  lifecycle {
    create_before_destroy = true
  }
}

# Waits until the certificate's DNS record has been seen by AWS.
resource "aws_acm_certificate_validation" "site" {
  provider        = aws.us_east_1
  certificate_arn = aws_acm_certificate.site.arn
}

resource "aws_cloudfront_origin_access_control" "site" {
  name                              = "${var.project}-site"
  origin_access_control_origin_type = "s3"
  signing_behavior                  = "always"
  signing_protocol                  = "sigv4"
}

# AWS's own ready-made policies, looked up by name.
data "aws_cloudfront_cache_policy" "cache_static_files" {
  name = "Managed-CachingOptimized"
}

data "aws_cloudfront_cache_policy" "never_cache" {
  name = "Managed-CachingDisabled"
}

data "aws_cloudfront_origin_request_policy" "pass_everything" {
  name = "Managed-AllViewerExceptHostHeader"
}

resource "aws_cloudfront_distribution" "site" {
  enabled             = true
  comment             = "${var.project}: interface and API"
  aliases             = [var.site_domain]
  default_root_object = "index.html"
  price_class         = "PriceClass_200" # adds edge locations in India and the rest of Asia to North America and Europe
  http_version        = "http2and3"

  origin {
    origin_id                = "site"
    domain_name              = aws_s3_bucket.site.bucket_regional_domain_name
    origin_access_control_id = aws_cloudfront_origin_access_control.site.id
  }

  # The API as a Lambda function, through its function URL. CloudFront signs every request
  # for it (origin access control), so the URL answers nobody else.
  origin {
    origin_id                = "function"
    domain_name              = local.function_url_host
    origin_access_control_id = aws_cloudfront_origin_access_control.api.id

    custom_origin_config {
      http_port              = 80
      https_port             = 443
      origin_protocol_policy = "https-only"
      origin_ssl_protocols   = ["TLSv1.2"]
      origin_read_timeout    = 60 # long steps send a keep-alive every 15 seconds
    }
  }

  # Everything that is not the API: the built interface, cached at the edge.
  default_cache_behavior {
    target_origin_id       = "site"
    viewer_protocol_policy = "redirect-to-https"
    allowed_methods        = ["GET", "HEAD"]
    cached_methods         = ["GET", "HEAD"]
    cache_policy_id        = data.aws_cloudfront_cache_policy.cache_static_files.id
    compress               = true
  }

  # The API: never cached, cookies and bodies passed through, and not compressed, because
  # compression would hold back the answer's stream. Every header but Host goes along,
  # including the body's hash the interface sends for the function URL's signature.
  ordered_cache_behavior {
    path_pattern             = "/api/*"
    target_origin_id         = "function"
    viewer_protocol_policy   = "https-only"
    allowed_methods          = ["GET", "HEAD", "OPTIONS", "PUT", "POST", "PATCH", "DELETE"]
    cached_methods           = ["GET", "HEAD"]
    cache_policy_id          = data.aws_cloudfront_cache_policy.never_cache.id
    origin_request_policy_id = data.aws_cloudfront_origin_request_policy.pass_everything.id
    compress                 = false
  }

  restrictions {
    geo_restriction {
      restriction_type = "none"
    }
  }

  viewer_certificate {
    acm_certificate_arn      = aws_acm_certificate_validation.site.certificate_arn
    ssl_support_method       = "sni-only"
    minimum_protocol_version = "TLSv1.2_2021"
  }
}

# The distribution, its bucket policy and the function's two permissions used to be optional,
# for running on the EC2 server without CloudFront. These keep the existing ones under their
# new names instead of replacing them.
moved {
  from = aws_cloudfront_distribution.site[0]
  to   = aws_cloudfront_distribution.site
}

moved {
  from = aws_s3_bucket_policy.site[0]
  to   = aws_s3_bucket_policy.site
}

moved {
  from = aws_lambda_permission.cloudfront_calls_the_url[0]
  to   = aws_lambda_permission.cloudfront_calls_the_url
}

moved {
  from = aws_lambda_permission.cloudfront_invokes[0]
  to   = aws_lambda_permission.cloudfront_invokes
}
