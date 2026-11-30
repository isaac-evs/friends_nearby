# SES sender identity. AWS emails a verification link to this address; the
# identity stays "pending" until it is clicked. New SES accounts are in the
# sandbox: they can only send to verified recipients until production access
# is granted.
resource "aws_ses_email_identity" "from" {
  count = var.mail_from == "" ? 0 : 1
  email = var.mail_from
}
