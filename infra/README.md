# infra/

Terraform for MedAssist's live AWS resources (see CLAUDE.md for the full
architecture and roadmap). State lives remotely in S3 with DynamoDB locking —
never commit `terraform.tfstate*` (already in `.gitignore`).

## One-time backend bootstrap

The main config's S3 backend can't be initialized until the bucket and lock
table it points at actually exist, so that chicken-and-egg is broken by a
separate `bootstrap/` config that uses local state:

```
cd infra/bootstrap
terraform init
terraform apply
```

This creates the `medassist-tf-state` S3 bucket (versioned, encrypted,
public access blocked) and the `medassist-tf-locks` DynamoDB table. Run this
once, ever. Don't re-run `apply` here afterward — `bootstrap/` isn't part of
the regular workflow below.

Then initialize the real config against that backend:

```
cd infra
terraform init
```

## Importing existing resources

Nothing in `infra/*.tf` yet besides the backend/provider — the live
resources (DynamoDB table, SNS topic, Lambda + role, API Gateway, S3 site
bucket, CloudWatch dashboard + alarm) get added one at a time via
`terraform import`, each verified with a clean `terraform plan` before
moving to the next. See the import order and conventions in CLAUDE.md.
