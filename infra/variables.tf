variable "aws_region" {
  description = "AWS region for all MedAssist resources"
  type        = string
  default     = "us-east-2"
}

variable "project_tags" {
  description = "Common tags applied to every MedAssist resource"
  type        = map(string)
  default = {
    project    = "medassist"
    managed_by = "terraform"
  }
}
