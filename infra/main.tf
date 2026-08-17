terraform {
  required_version = ">= 1.5"

  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = "~> 5.0"
    }
  }

  backend "s3" {
    bucket         = "medassist-tf-state"
    key            = "medassist/terraform.tfstate"
    region         = "us-east-2"
    dynamodb_table = "medassist-tf-locks"
    encrypt        = true
  }
}

provider "aws" {
  region = var.aws_region
}
