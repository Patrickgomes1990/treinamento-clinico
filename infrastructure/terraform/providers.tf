terraform {
  required_version = ">= 1.10.0"

  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = "~> 6.0"
    }
  }
}

provider "aws" {
  region  = "us-east-2"
  profile = "aws-lab"

  default_tags {
    tags = {
      Project     = "treinamento-clinico"
      Environment = "dev"
      ManagedBy   = "Terraform"
    }
  }
}