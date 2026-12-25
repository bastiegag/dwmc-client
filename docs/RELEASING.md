# Development and Releases

`staging` is the GitHub default branch and is used for integration; `main` is
the stable production branch. Their intended deployment roles and current
infrastructure status are documented in [Deployment](deployment.md).

The exact staging acceptance evidence and its SHA boundary are recorded in
[Deployment](deployment.md). A read-only release preview is implemented in
`.github/workflows/release-preview.yml`; it does not perform a release or
deployment. Production Vercel credentials, project/environment settings, API
origin, and release compatibility are not verified. See [Security](security.md)
for the audit limitations.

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
the maintainer confirms it is set, and issue #14 records one successful
automatic run for a specific staging SHA. Production is intended to be a
protected manual deployment from a validated current `main` revision and
remains unverified. Follow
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
for setup details. The package remains private at `0.1.0`. No version bump,
tag, release, or production deployment is part of the release-preview phase.

## Read-only release preview

Run `.github/workflows/release-preview.yml` manually from `staging` with an
exact SemVer version (without `v`) and the full SHA of the current `main` tip.
Optional inputs select a published backend release tag and a staging Vercel
workflow run for inspection. The job checks out trusted tooling from `staging`,
has only read-only `contents` and `actions` permissions, uses no production
Environment or deployment credentials, and performs no Vercel calls or remote
writes. A blocked preview still reports the evidence and missing prerequisites;
the result is **always BLOCKED** in this phase.

The reviewed `staging` → `main` release PR must set `package.json` to the
intended SemVer version, document acceptance for its exact staging source SHA,
and be merged with a merge commit. The resulting `main` merge SHA is different
from the staging source SHA and PR validation SHA; use that merge SHA as the
preview input only after its push checks succeed. The preview accepts only the
exact current `main` tip, validates its successful push-triggered CI, E2E, and
CodeQL checks, and verifies `package.json` at that merge SHA. The second parent
of the merge commit identifies the staging source. If a staging deployment run
is supplied, its source must exactly match that parent; mere ancestry or the
successful historical deployment in issue #14 does not make it evidence for
another staging SHA.

Application and Storybook build evidence is reported separately. The exact
main CI run must include successful `Build`, `Production-preview smoke tests`,
and `Build Storybook` steps. Staging deployment results are independently
reported for the application and Storybook; missing, failed, or partial
deployment evidence is not hidden by a green main build. Production deployment,
domain, and smoke checks are not run. A proposed tag and notes are generated
only from the validated Git history and the latest prior SemVer tag on its
first-parent path. For the first release the actual initial commit is used;
no previous tag is invented. Existing tags and a version mismatch block the
candidate.

### Backend release identity is not contract compatibility

When a backend release tag is supplied, the tool reads the public
`bastiegag/dwmc-api` GitHub Release, resolves the tag to an exact commit, checks
the backend package version, and records whether `docs/api.md` exists at that
commit. It does not request a broader token. A missing tag, inaccessible
repository, or absent contract source is reported separately. Even a verified
backend release and contract document do **not** establish frontend/API
compatibility; no release-specific contract test or reviewed compatibility
evidence is currently available. Matching version numbers, green backend CI,
a staging deployment, or the backend preview workflow do not establish
compatibility.

At this phase's review, backend issue
[#24](https://github.com/bastiegag/dwmc-api/issues/24) remains open, merged
backend PR
[#31](https://github.com/bastiegag/dwmc-api/pull/31) provides only a
read-only preflight, and the backend repository has no published GitHub
Release. Its preview is not a backend release identity or compatibility
evidence.

### Release prerequisites still outstanding

Before any production release:

- Establish and review backend contract compatibility against the exact
  backend release and the frontend revision. Record concrete contract
  validation, not version equality or CI status.
- Protect the production GitHub Environment with the `main` restriction and
  required approval. Isolate application and Storybook Vercel projects,
  project IDs, credentials, environment values, and domains.
- Verify the exact prebuilt application and Storybook artifacts associated
  with the validated source and deployed revisions. Never promote a Vercel
  Preview artifact to Production.
- Verify intended production app and Storybook domains, HTTPS, security
  headers, Vercel identities, and absence of staging API/Auth origins in
  compiled application assets. Confirm signup policy in both the frontend
  build and Supabase project; validate API and Auth isolation.
- Run production application route/asset/auth/API smoke tests and Storybook
  entry, iframe, story asset, and security-header smoke tests with synthetic
  data only.
- Prevent duplicate native Vercel and GitHub Actions deployments for the same
  release. Reconcile ambiguous deployment outcomes without repeating create
  requests.
- Document and exercise independent recovery if only the application or only
  Storybook deploys. Retain the last known-good artifact and roll back the
  affected project without promoting a Preview deployment.
- Ensure every production path, including direct manual dispatch in
  `vercel-deploy.yml`, enforces the same approved release prerequisites. This
  read-only preview does not gate that existing path.

Publish the `v`-prefixed tag and release notes only after the reviewed
production release has passed its required checks and deployment acceptance.
The preview itself creates neither.
