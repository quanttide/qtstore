variable "region" {
  description = "阿里云地域"
  type        = string
  default     = "cn-hangzhou"
}

variable "project" {
  description = "项目名（资源命名前缀）"
  type        = string
  default     = "qtstore"
}

variable "environment" {
  description = "环境名（资源命名后缀）"
  type        = string
  default     = "prod"
}

variable "image" {
  description = "FC 容器镜像（ACR 地址）。由 CI 注入"
  type        = string
  default     = ""
}

variable "fc_memory" {
  description = "FC 函数内存（MB）"
  type        = number
  default     = 256
}

variable "fc_timeout" {
  description = "FC 函数超时（秒）"
  type        = number
  default     = 30
}
