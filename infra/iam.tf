# Replaces the AdministratorAccess attachment on medassist-lambda-role with a
# policy scoped to exactly what lambda_function.py does: query the products
# table, publish to the alerts topic, put custom metrics, and write logs.
#
# References the role via data source rather than importing it as a managed
# resource, so this doesn't depend on the role being under full Terraform
# management yet. See infra/README.md for the apply sequence — this must NOT
# be applied until the new policy is verified sufficient; detaching
# AdministratorAccess happens only after that.

data "aws_caller_identity" "current" {}

data "aws_iam_role" "medassist_lambda" {
  name = "medassist-lambda-role"
}

data "aws_iam_policy_document" "medassist_lambda_least_privilege" {
  statement {
    sid       = "ProductLookup"
    effect    = "Allow"
    actions   = ["dynamodb:Query"]
    resources = ["arn:aws:dynamodb:${var.aws_region}:${data.aws_caller_identity.current.account_id}:table/medassist-products"]
  }

  statement {
    sid       = "PublishAlerts"
    effect    = "Allow"
    actions   = ["sns:Publish"]
    resources = ["arn:aws:sns:${var.aws_region}:${data.aws_caller_identity.current.account_id}:medassist-alerts"]
  }

  statement {
    sid       = "CustomMetrics"
    effect    = "Allow"
    actions   = ["cloudwatch:PutMetricData"]
    # PutMetricData has no resource-level permissions to scope to.
    resources = ["*"]
  }

  statement {
    sid       = "LambdaLogging"
    effect    = "Allow"
    actions = [
      "logs:CreateLogGroup",
      "logs:CreateLogStream",
      "logs:PutLogEvents",
    ]
    resources = ["arn:aws:logs:${var.aws_region}:${data.aws_caller_identity.current.account_id}:log-group:/aws/lambda/medassist-api:*"]
  }
}

resource "aws_iam_policy" "medassist_lambda_least_privilege" {
  name        = "medassist-lambda-least-privilege"
  description = "Scoped permissions for medassist-api: DynamoDB product lookup, SNS alert publish, CloudWatch metrics, Lambda logging"
  policy      = data.aws_iam_policy_document.medassist_lambda_least_privilege.json

  tags = var.project_tags
}

resource "aws_iam_role_policy_attachment" "medassist_lambda_least_privilege" {
  role       = data.aws_iam_role.medassist_lambda.name
  policy_arn = aws_iam_policy.medassist_lambda_least_privilege.arn
}
