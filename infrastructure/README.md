# AWS Infrastructure — Clinical Training Platform

## Overview

This directory contains the Infrastructure as Code (IaC) configuration for the Clinical Training Platform.

The current AWS implementation focuses on secure document storage using Amazon S3, with access controlled through AWS IAM.

Infrastructure is managed with Terraform.

## Architecture

Application (future ECS workload)
    |
    v
ECS Task Role
    |
    v
IAM Policy
    |
    v
Amazon S3 Bucket
    |
    v
documentos/ prefix

## Implemented AWS Resources

| Resource | Purpose |
|---|---|
| Amazon S3 Bucket | Stores clinical research training documents |
| S3 Public Access Block | Prevents public bucket access |
| S3 Server-Side Encryption | Enables AES-256 encryption |
| S3 Versioning | Preserves previous object versions |
| IAM Policy | Restricts document access to a specific S3 prefix |
| IAM Role | Defines the identity intended for ECS application tasks |

## IAM Security

The IAM policy follows the principle of least privilege.

Allowed operations:

- s3:ListBucket — limited to the documentos/ prefix.
- s3:GetObject — allows reading objects inside documentos/.
- s3:PutObject — allows uploading objects inside documentos/.

The policy does not grant object deletion permissions.

The trust policy allows ecs-tasks.amazonaws.com to assume the ECS Task Role.

## Terraform Structure

~~~text
infrastructure/
├── README.md
└── terraform/
    ├── .terraform.lock.hcl
    ├── iam.tf
    ├── main.tf
    ├── outputs.tf
    ├── providers.tf
    └── variables.tf
~~~

## Prerequisites

- Terraform >= 1.10.0
- AWS CLI
- AWS credentials configured outside the repository

The current local configuration uses the AWS CLI profile aws-lab and region us-east-2.

## Terraform Commands

Run commands from the terraform directory:

~~~bash
terraform init
terraform validate
terraform plan
~~~

Apply changes only after reviewing the plan and explicitly approving the operation:

~~~bash
terraform apply
~~~

Terraform operations can modify AWS resources and incur costs.

## Current Scope and Limitations

The current implementation provides the S3 storage foundation and IAM permissions intended for application integration.

The ECS cluster, service, task definition, networking and deployment pipeline are not provisioned by this Terraform configuration yet.

This is a development and learning environment, not a production deployment.

## Security Considerations

- Never commit AWS credentials or secret environment files.
- Never commit Terraform state files.
- Keep S3 public access blocked.
- Use IAM roles instead of long-lived access keys for workloads running on AWS.
- Review IAM permissions whenever application requirements change.

---

Project: Clinical Training Platform  
Cloud Provider: Amazon Web Services (AWS)  
Infrastructure as Code: Terraform  
Primary Services: Amazon S3 and AWS IAM
