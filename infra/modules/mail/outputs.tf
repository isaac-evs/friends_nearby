output "identity_arn" {
  value = var.mail_from == "" ? "" : aws_ses_email_identity.from[0].arn
}
