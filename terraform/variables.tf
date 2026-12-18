variable "aws_region" {
  description = "AWS region for provisioning the 2 EC2 nodes"
  type        = string
  default     = "ap-southeast-1"
}

variable "instance_type" {
  description = "EC2 instance type (2 vCPU, 4 GiB RAM)"
  type        = string
  default     = "c7i-flex.large"
}

variable "key_name" {
  description = "Existing AWS EC2 Key Pair name for SSH and Ansible access"
  type        = string
  default     = "devops-key"
}

variable "root_volume_size" {
  description = "Root EBS gp3 volume size in GiB"
  type        = number
  default     = 20
}

variable "allowed_ssh_cidr" {
  description = "CIDR block allowed to connect over SSH (port 22) and K3s API (6443)"
  type        = string
  default     = "0.0.0.0/0"
}

variable "project_name" {
  description = "Resource naming prefix"
  type        = string
  default     = "incident-hub"
}
