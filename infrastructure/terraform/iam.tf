
# ============================================================
# 1. DOCUMENTO DA POLITICA DE ACESSO AO S3
# Define quais operacoes a aplicacao pode executar.
# ============================================================

data "aws_iam_policy_document" "s3_documentos_app" {

  # Permite listar objetos somente no prefixo documentos/.
  statement {
    sid    = "ListarDocumentos"
    effect = "Allow"

    actions = [
      "s3:ListBucket"
    ]

    # ARN do bucket, sem sufixo de objeto.
    resources = [
      aws_s3_bucket.documentos.arn
    ]

    # Limita a listagem ao prefixo documentos/.
    condition {
      test     = "StringLike"
      variable = "s3:prefix"

      values = [
        "documentos/",
        "documentos/*"
      ]
    }
  }

  # Permite ler e enviar objetos dentro de documentos/.
  statement {
    sid    = "LerEEnviarDocumentos"
    effect = "Allow"

    actions = [
      "s3:GetObject",
      "s3:PutObject"
    ]

    # ARN dos objetos, limitado ao prefixo documentos/.
    resources = [
      "${aws_s3_bucket.documentos.arn}/documentos/*"
    ]
  }
}

# ============================================================
# 2. CRIACAO DA POLITICA IAM
# Transforma as regras acima em uma politica AWS.
# ============================================================

resource "aws_iam_policy" "s3_documentos_app" {
  name        = "treinamento-clinico-s3-documentos"
  description = "Permite listar, ler e enviar documentos no bucket do Treinamento Clinico"

  policy = data.aws_iam_policy_document.s3_documentos_app.json

  tags = {
    Name = "treinamento-clinico-s3-documentos"
  }
}

# ============================================================
# 3. POLITICA DE CONFIANCA DA ECS TASK ROLE
# Define qual servico pode assumir essa identidade.
# ============================================================

data "aws_iam_policy_document" "ecs_task_assume_role" {

  statement {
    sid    = "AllowEcsTasksToAssumeRole"
    effect = "Allow"

    actions = [
      "sts:AssumeRole"
    ]

    principals {
      type = "Service"

      identifiers = [
        "ecs-tasks.amazonaws.com"
      ]
    }
  }
}

# ============================================================
# 4. CRIACAO DA ECS TASK ROLE
# Identidade utilizada pelo codigo dentro do container.
# ============================================================

resource "aws_iam_role" "ecs_task_role" {
  name               = "treinamento-clinico-ecs-task-role"
  assume_role_policy = data.aws_iam_policy_document.ecs_task_assume_role.json

  tags = {
    Name = "treinamento-clinico-ecs-task-role"
  }
}

# ============================================================
# 5. ASSOCIACAO DA POLITICA S3 COM A ECS TASK ROLE
# Concede a essa identidade as permissoes definidas na secao 1.
# ============================================================

resource "aws_iam_role_policy_attachment" "ecs_s3_documentos" {
  policy_arn = aws_iam_policy.s3_documentos_app.arn
  role       = aws_iam_role.ecs_task_role.name
}
