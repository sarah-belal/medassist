# CLAUDE.md — MedAssist

## What this project is
AI-powered health product recommender. User describes symptoms → Claude API classifies
condition/severity/categories → DynamoDB lookup returns matching OTC products and
supplements → response includes reasoning, doctor guidance, and a disclaimer.
Portfolio project. Owner is a data engineer learning AI engineering and IaC — treat
every task as both a deliverable and a teaching moment (see Communication style).

## Architecture (all live in us-east-2)
- Frontend: React single-page app, hosted on S3 static site (`medassist-app-site`)
- API: API Gateway (id `bxip1rz4rh`) → Lambda `medassist-api` (Python)
- AI: Anthropic Claude API, called from the Lambda with a JSON-only system prompt
- Data: DynamoDB table `medassist-products` (seeded by `load_products.py`)
- Monitoring: CloudWatch dashboard `MedAssist-Dashboard`, custom metrics in
  namespace `MedAssist`, alarm `medassist-alerts`
- Alerts: SNS topic `medassist-alerts` (email on each query)
- IAM: Lambda role `medassist-lambda-role` (currently over-permissioned —
  AdministratorAccess; reducing this to least-privilege is a roadmap item)
- Dev box: EC2 instance `medassist-dev`

## Repo layout
- `lambda_function.py` — the entire backend: Claude call, severity/category parsing,
  DynamoDB product lookup, CloudWatch metrics, SNS notification
- `load_products.py` — one-time DynamoDB seeding script
- `src/` — React frontend (App.js is the component; app.js has the API logic)
- `frontend/` — static site assets
- `infra/` — Terraform (being introduced; see Roadmap)
- `venv/`, `package/`, `*.zip` — build artifacts wrongly committed; slated for
  .gitignore cleanup. NEVER read, edit, or reason about files under these paths.

## Communication style (important)
- Write the code yourself — the owner will not be writing it. Do not narrate
  while working; save all explanation for after the task is complete.
- For multi-file or architectural changes, the owner starts the session in plan
  mode — present the plan there and let the plan-approval flow handle sign-off.
  If plan mode isn't active and the task is small, just proceed.
- Once a task is underway, execute it fully end to end — including branch,
  commits, push, and opening the PR per the git workflow — without pausing to
  ask "should I proceed?" or "want me to continue?". Risky operations are
  governed by the permission rules in .claude/settings.json (push/apply/AWS
  writes prompt; destructive ops are blocked); never add conversational
  confirmations on top of those prompts.
- After completing each task, give one structured recap in this exact format:
  - **What I did** — the changes, file by file, in plain language
  - **Why** — the purpose behind each change and the problem it solves
  - **How it works** — the key mechanism or concept, explained simply
  - **What to remember** — the 1-2 takeaways worth knowing for interviews
- Keep the recap tight: clear structure over length. The owner will ask
  follow-ups when she wants more depth on any part.
- Prefer showing a diff summary over restating code in prose.

## Conventions and guardrails
- Python: keep the Lambda dependency-light (boto3 + anthropic). No frameworks
  in the Lambda unless explicitly requested.
- Never hardcode secrets. The Anthropic API key comes from Lambda environment
  variables. Never print or commit keys, ARNs are fine (already public in repo).
- Destructive AWS operations (`terraform destroy`, resource deletion) and IAM
  changes are gated by .claude/settings.json — deny rules block the former,
  ask rules prompt on the latter. Rely on those prompts; don't additionally
  ask in chat. These are LIVE resources: if a needed operation is blocked by
  a deny rule, stop and explain rather than working around it.
- `terraform plan` freely; `terraform apply` triggers a permission prompt —
  always show the plan summary in chat before running apply so the owner
  knows what she's approving.
- Don't touch the deployed Lambda console config by hand — once Terraform owns a
  resource, all changes go through Terraform.
- Keep the medical system prompt's JSON contract stable: `condition`,
  `explanation`, `severity` (mild|moderate|see_doctor), `categories`,
  `supplement_categories`, `when_to_see_doctor`, `disclaimer`. Frontend and
  metrics depend on these keys. Changes to this contract need explicit approval.
- Valid product categories are fixed: pain_relief, allergy, skin_rash, cold_flu,
  digestive; supplement_immune, supplement_skin, supplement_pain,
  supplement_digestive.

## Terraform conventions (infra/)
- State: S3 backend with DynamoDB state locking (create a separate
  `medassist-tf-state` bucket and `medassist-tf-locks` table; never local state
  in git).
- Structure: `main.tf`, `variables.tf`, `outputs.tf`, one file per service area
  as it grows (`lambda.tf`, `api_gateway.tf`, `dynamodb.tf`, `monitoring.tf`).
- Import existing resources with `terraform import` + matching resource blocks;
  verify with `terraform plan` showing no changes before moving to the next
  resource. Never recreate a live resource to avoid an import.
- Import order (each verified with a clean plan before the next):
  1. DynamoDB table  2. SNS topic  3. Lambda + role  4. API Gateway
  5. S3 site bucket  6. CloudWatch dashboard + alarm
- Tag everything: `project = "medassist"`, `managed_by = "terraform"`.

## Roadmap (work top-down unless told otherwise)
1. Repo hygiene: add .gitignore (venv/, package/, *.zip, .terraform/,
   terraform.tfstate*, node_modules/, .env), remove tracked artifacts from git.
2. Terraform: backend setup, then import existing resources per the order above.
3. IAM least-privilege: replace AdministratorAccess on `medassist-lambda-role`
   with scoped policies, applied via Terraform.
4. MedAssist v2 (separate effort): rebuild backend flow as a LangGraph workflow —
   intake → severity node → conditional routing (see_doctor short-circuit /
   clarifying-question loop / product lookup) — with any new infra added through
   Terraform.
5. Multi-agent product ingestion: an agent pipeline that keeps
   `medassist-products` up to date dynamically with new OTC products and
   supplements, with accuracy as the top priority. Target design:
   - Researcher agent — finds candidate products for the fixed category list
   - Validator agent — independently verifies product facts (name, active
     ingredients, category fit) against sources; rejects anything unverifiable
   - Schema/dedup gate — deterministic code (not an LLM) that enforces the
     DynamoDB item schema, valid categories, and no duplicates
   - Writer agent — stages validated items and writes to DynamoDB
   Accuracy rules: no agent writes to the table without passing validation;
   log every accepted AND rejected item with the reason; start in dry-run mode
   (staged output reviewed by owner) before enabling autonomous writes.
   All new infra (EventBridge schedule, staging table, etc.) via Terraform.

## Git workflow
- One feature branch per roadmap item, named `feat/<short-name>` (e.g.
  `feat/repo-hygiene`, `feat/terraform-backend`, `feat/import-dynamodb`,
  `feat/iam-least-privilege`). Multi-session items (like the Terraform imports)
  can use one branch per resource.
- Never commit directly to `main`. Flow: branch → commits → `gh pr create` with
  a summary of what/why → owner reviews and merges on GitHub → delete the branch.
- Write the PR description in the same structure as the task recap: What I did /
  Why / How it works / What to remember.
- Commit messages: short imperative subject line, e.g. "Add .gitignore and
  untrack build artifacts". One logical change per commit.
- The tag `v1-original` marks the pre-refactor state of the project. Never move,
  delete, or reuse it.
- Never force-push, rebase `main`, or delete branches that aren't merged without
  explicit confirmation.

## Definition of done for any task
- Code runs / plan is clean, no secrets introduced, README or this file updated
  if behavior or infra changed, and a 3-bullet summary delivered.
