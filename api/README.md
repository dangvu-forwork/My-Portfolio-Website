# Publishing API

The API is a Vercel-compatible Web `fetch` function under the repository-root `api/` directory. It keeps the Supabase service-role key and administrator password on the server. The browser only receives the public Supabase anon key and short-lived signed image-upload tokens.

The local Vite proxy is configured. The Vercel project should use `website/` as its root directory; `website/api/` forwards API requests to the shared handler here.

## Local setup

Local development must use the separate development Supabase project, not the production project.

1. Copy `.env.development.example` to `.env.development` and fill in the development project's URL, secret API key, and unique development admin credentials.
2. Copy `website/.env.development.example` to `website/.env.development` and fill in the same development project's URL and publishable key. Never put a secret API key in the website environment.
3. Install dependencies at the repository root and in `website/`.
4. In separate terminals, run `npm run dev:api` from the repository root and `npm run dev` from `website/`.

The local API explicitly loads only the root `.env.development`; it does not fall back to `.env`. Vite loads `website/.env.development` in development mode. Both real files are ignored by Git.

## Supabase migrations

Production and development are separate hosted Supabase projects. Apply the same versioned migrations from `api/supabase/migrations/` to each project independently. The scripts use an explicit remote project ref rather than the checkout's linked-project metadata:

1. Authenticate with `npm run supabase:login` if needed.
2. Create the separate development project with `npm run supabase:project:create:dev`. Complete the CLI prompts and keep its database password private.
3. Find both project refs with `npm exec -- supabase projects list`. A ref is also the hostname prefix in its Supabase URL.
4. Review and apply migrations to development first, replacing `YOUR_DEV_PROJECT_REF` with its ref:

   ```powershell
   npm run db:migrations:dev -- --remote=YOUR_DEV_PROJECT_REF
   npm run db:push:dry-run:dev -- --remote=YOUR_DEV_PROJECT_REF
   npm run db:push:dev -- --remote=YOUR_DEV_PROJECT_REF
   ```

5. Apply to production only after the development migration and preview have been verified:

   ```powershell
   npm run db:migrations:prod -- --remote=YOUR_PRODUCTION_PROJECT_REF
   npm run db:push:dry-run:prod -- --remote=YOUR_PRODUCTION_PROJECT_REF
   npm run db:push:prod -- --remote=YOUR_PRODUCTION_PROJECT_REF
   ```

The CLI project configuration lives in `api/supabase/config.jsonc`; these commands target the ref supplied on each invocation, so an old `supabase link` cannot silently redirect a push. Keep future schema changes in new migration files and push to development before production.

## Vercel deployment

Vercel project configuration and environment variables are managed with Terraform in `infra/vercel/`. The project uses `website/` as its root directory; `website/vercel.json` installs dependencies from both package manifests, and `website/api/` forwards requests to the shared handler in the repository-root `api/` directory. Vercel enables source files outside the root directory by default for newly created projects.

1. Install Terraform 1.11 or later and copy `infra/vercel/terraform.tfvars.example` to the ignored `infra/vercel/terraform.tfvars`.
2. Set `vercel_team_id` to the Vercel account/team ID that owns the project. Keep the provider and project explicitly scoped to the same ID. Fill in production values from the existing production project and development values from the separate development project. Use distinct admin passwords and session secrets. Do not commit or share the real `.tfvars`; server credentials and the Vercel API token are write-only or ephemeral Terraform inputs.
3. Ensure the Vercel GitHub integration has access to the repository, then run `npm run infra:vercel:init`.
4. Review the proposed changes with `npm run infra:vercel:plan`, then create/update the project with `npm run infra:vercel:apply`.

The Terraform provider creates the Vercel project, connects the repository, and assigns production Supabase values only to Production and development Supabase values only to Preview. Secret values use the provider's write-only arguments and ephemeral inputs, so they are not saved in Terraform state; the local `.tfvars` file still contains them and must remain private. Increment `secret_value_version` when rotating production credentials and `development_secret_value_version` when rotating development credentials so Terraform updates them.

All Vercel Preview deployments share the development Supabase project; their data and Storage are isolated from production, but not from each other. Production credentials are never assigned to Preview. Re-deploy after changing Vercel environment variables so the new values are applied to the deployment.

After deployment, verify `https://<deployment-host>/api/health` returns `{"status":"ok"}`. Then sign in using **Start → Switch to Administrator** and the `ADMIN_PASSWORD` value.

## Webpage Maker documents

New pages use document version 4. Elements form a recursive tree: any component or group can contain children, and the Window / Canvas is the root. Each node stores Position and Size as scale percentages plus pixel offsets on both axes, relative to its direct parent. Image components, Box background images, and the page background store Hue, Saturation, Brightness, and image Opacity together as image-effect values; component opacity remains independent. Version 3 documents remain accepted by the API and are normalized when displayed; publishing and previewing use the safe JSON document format rather than executable page code.

## Endpoints

- `GET /api/admin/session`, `POST /api/admin/login`, `POST /api/admin/logout`
- `POST /api/assets/upload-url` creates an administrator-only signed Storage upload
- `GET /api/pages` returns published pages newest first
- `GET /api/pages/:slug` returns one published page document
- `POST /api/pages` publishes a validated page document; local image data must already have been uploaded
- `GET /api/health` checks that the function is responding

Apply the SQL migration before publishing. Until the local environment values are configured, database and administrator endpoints return explicit configuration errors.
