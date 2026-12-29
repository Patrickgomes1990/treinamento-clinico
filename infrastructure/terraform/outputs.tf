output "bucket_documentos_nome" {
  description = "Nome do bucket S3 de documentos"
  value       = aws_s3_bucket.documentos.bucket
}

output "bucket_documentos_arn" {
  description = "ARN do bucket S3 de documentos"
  value       = aws_s3_bucket.documentos.arn
}