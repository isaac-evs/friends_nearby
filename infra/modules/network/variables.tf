variable "name" {
  type = string
}

variable "vpc_cidr" {
  type = string
}

variable "enable_nat" {
  type    = bool
  default = false
}
