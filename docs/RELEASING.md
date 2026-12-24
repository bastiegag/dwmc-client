# Development and Releases

`staging` is the GitHub default branch and is used for integration; `main` is
the stable production branch. Their intended deployment roles and current
infrastructure status are documented in [Deployment](deployment.md).

The maintainer-confirmed staging deployment results and remaining automatic
deployment check are recorded in [Deployment](deployment.md). Production
Vercel credentials, project/environment settings, API origin, and the beta
release process are not verified. The repository's Vercel workflow builds and
deploys prebuilt artifacts, but the configured staging activation variable is
not evidence that an automatic deployment has completed. See
[Security](security.md) for the audit limitations.

## Local Workflow

1. Start the local `dwmc-api` service.
2. Configure `.env.local` from `.env.example`.
3. Run `npm run dev` to start the Vite development server.
4. Run `npm run validate` before opening a pull request.

The Vite server proxies `/api/v1` to `http://localhost:3000`. Supabase is used
for Auth only. Domain requests carry the Supabase access token to the local API,
which validates it and reads application data from local PostgreSQL through Prisma.

## Branch and Pull Request Flow

Follow the branch naming, target, merge, hotfix synchronization, and permanent
branch rules in [Development](development.md#branch-and-pull-request-workflow).
CI and Playwright validate pull requests to both permanent branches and run
again on pushes to both branches. CodeQL analyzes both branches on pull
requests and pushes, and continues its scheduled scan. Dependency Review runs
on pull requests to either branch.

The CI workflows remain validation-only and their required status-check names
are unchanged. A separate workflow_run deployment workflow can deploy staging
after successful push CI when the repository activation variable is enabled;
the maintainer confirms it is set, but automatic execution remains
unverified. Production is intended to be a protected manual deployment from a
validated current `main` revision and remains unverified. Follow
[Deployment](deployment.md) before any release.

## Quality Gate

GitHub Actions runs formatting, linting, dependency checks, typechecking, unit
tests, a production build followed by production-preview smoke tests, and the
Storybook build on pull requests and pushes to `staging` and `main`. A separate
E2E workflow starts the local Vite server on both branches. Those CI workflows
do not deploy, run remote migrations, or require hosted database credentials.
The distinct Vercel workflow verifies the current commit tip and all required
push checks before it deploys prebuilt application and Storybook output; see
[Deployment](deployment.md).

## Environment

The frontend requires `VITE_APP_URL`, `VITE_API_URL`, `VITE_SUPABASE_URL`, and
`VITE_SUPABASE_ANON_KEY`. `VITE_FEATURE_SIGNUP` controls the registration UI
and defaults to `false`. All `VITE_*` values are browser-visible and are
resolved when Vite builds the bundle; changing a deployment value requires a
new build and redeployment.

## Private beta registration

Set `VITE_FEATURE_SIGNUP=false` in the private-beta build. This hides the
registration link, redirects anonymous `/signup` navigation to `/login`, and
blocks the frontend registration service. The flag is not an authorization
boundary: direct requests to Supabase Auth can bypass frontend behavior.

Before beta release, disable public registration in the Supabase project:
open **Authentication → Settings → General** and turn off **Allow new users
to sign up**. Keep the Email provider enabled so existing users can continue
to sign in and request password resets. Supabase documents that with public
signups disabled, only existing users can sign in. Verify an existing user's
password login, recovery email, configured reset redirect, and password update
against the selected project before launch; no live project was changed or
verified during this task.

Supabase also provides administrative user invitation and provisioning
operations, including `auth.admin.inviteUserByEmail` and `auth.admin.createUser`.
These require a trusted admin context and must never use a service-role key in
this frontend. This application does not implement an invitation/provisioning
flow. If beta users are to be invited, verify the chosen project's behavior
with public signups disabled and provision them only through a trusted
administrator or server process.

For a future public release, explicitly set `VITE_FEATURE_SIGNUP=true` in the
build environment and enable public signups in Supabase, then rebuild and
redeploy. Do not enable the frontend alone; Supabase's project-level setting
must match the intended registration policy.

See [API integration](api.md), [testing](testing.md), and the repository README
for setup details. The package remains private at `0.1.0`; `v1.0.0-beta.1`
is a planned target, not a published release. Future production deployment is
deliberate future work and is not configured here.
