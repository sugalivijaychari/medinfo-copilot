# Secrets live in SSM Parameter Store, encrypted. The function reads them when it starts.

# Signs the approve and decline links and hashes codes and session tokens.
resource "random_password" "secret_key" {
  length  = 48
  special = false
}

resource "aws_ssm_parameter" "secret_key" {
  name  = "/${var.project}/secret-key"
  type  = "SecureString"
  value = random_password.secret_key.result
}

# The Anthropic key is put there by hand (see docs/aws-deployment.md); this only looks it up
# so the function is allowed to read exactly that parameter.
data "aws_ssm_parameter" "anthropic_key" {
  name            = var.anthropic_key_parameter
  with_decryption = false
}
