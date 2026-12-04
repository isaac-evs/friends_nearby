variable "region" {
  type    = string
  default = "us-east-1"
}
variable "project" {
  type    = string
  default = "friends-nearby"
}
variable "environment" {
  type    = string
  default = "dev"
}
variable "vpc_cidr" {
  type    = string
  default = "10.20.0.0/16"
}
variable "redis_node_type" {
  type    = string
  default = "cache.t4g.micro"
}
variable "location_ttl_seconds" {
  description = "Redis TTL for inactive users' locations"
  type        = number
  default     = 120
}
variable "lambda_memory" {
  type    = number
  default = 256
}
variable "cors_origins" {
  description = "Extra browser origins allowed by CORS, in addition to the deployed website"
  type        = list(string)
  default     = ["http://localhost:5173"]
}

variable "mail_from" {
  description = "Verified SES sender for password-reset emails (e.g. you@example.com). Empty = email disabled, no NAT gateway is created."
  type        = string
  default     = ""
}

variable "jwt_ttl_hours" {
  description = "Lifetime of issued JWTs"
  type        = number
  default     = 168
}

variable "enable_nat" {
  description = "NAT gateway (~$32/month). Required for WebSocket pushes to clients and for SES email; only disable if you do not need real-time messages."
  type        = bool
  default     = true
}
