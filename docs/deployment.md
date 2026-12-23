# Deployment and Release

## Current status

The frontend is local-first V1. `staging` is the GitHub default branch and
integration branch; `main` is reserved for stable production releases. GitHub
Actions validates code and serves local test builds; it does not deploy the
frontend or backend. No live staging or production URL is currently documented
or verified. Local addresses such as `http://localhost:5182` (frontend) and
`http://localhost:3000` (API) are development-only, not staging URLs.

The repository has a `vercel.json` SPA rewrite, but that file alone does not
configure a Vercel project, domain, environment variables, or deployment.
There is no verified Render deployment, public API origin, or repository
Storybook publishing job. A public Storybook deployment is reported by issue
context, but its URL and Vercel project settings are not recorded here.
Separate staging and production Supabase projects have not been verified. Do
not infer deployed infrastructure from a successful build or from the presence
of provider-specific routing configuration.

| Capability                    | Intended strategy                                               | Status                                                                       |
| ----------------------------- | --------------------------------------------------------------- | ---------------------------------------------------------------------------- |
| Frontend development branches | Vercel Preview deployments                                      | Planned; no verified Vercel project or Preview URL.                          |
| Frontend staging              | Automatic deployment from `staging`                             | Planned; no verified staging URL or deployment record.                       |
| Backend staging               | Render deployment after successful CI                           | Planned; no verified Render service or public API URL.                       |
| Supabase                      | Separate staging and future production projects                 | Planned; project separation and redirect settings are not verified.          |
| Database migrations           | Reviewed and applied separately from backend runtime deployment | Required deployment boundary; remote migration automation is not configured. |
| Production release            | Controlled release from `main`                                  | Planned; no production deployment pipeline or URL.                           |
| Versioning                    | Semantic version, Git tag, and GitHub Release                   | Planned; no release/tag workflow or published release.                       |
| Storybook                     | Separate public Vercel project                                  | Reported deployed; URL and response headers need verification.               |

GitHub deployment records and staging/production environments were not present
when this document was reviewed. Obtain and verify the actual service URLs and
environment settings before referring to any deployment as available.

`package.json` declares the package `private` at version `0.1.0`. The intended
beta target `v1.0.0-beta.1` is not the package's current version and no release
or deployment is created by this guide.

## Build artifact and preview

`npm run build` type-checks project references and emits the static Vite SPA
to `dist/`. Vite reads `VITE_*` values at build time; these values are
embedded in the generated JavaScript and are not runtime secrets. Changing a
production API URL, Supabase project, app origin, or Signup flag requires a
new build.

`npm run preview` serves the existing local build for inspection. It is not a
production server and does not configure TLS, headers, API reverse proxy,
authentication policy, cache headers, or SPA fallback on a hosting provider.
Vercel SPA fallback is configured in [`vercel.json`](../vercel.json): requests
are rewritten internally to `/index.html`, leaving the browser URL unchanged.
Vercel's static-file resolution continues to serve files such as hashed JS/CSS
assets before the rewrite. The fallback lets React Router handle valid nested
routes, authentication/password recovery routes, and unknown application
routes. It does not alter or define response security headers; configure and
verify those separately for the deployment.

For local production-preview smoke tests, build first with deterministic,
non-secret values and then run the production config:

```bash
VITE_APP_URL=http://localhost:5185 \
VITE_API_URL=/api/v1 \
VITE_SUPABASE_URL=https://example.supabase.co \
VITE_SUPABASE_ANON_KEY=test-anon-key \
VITE_FEATURE_SIGNUP=false \
npm run build

npm run test:e2e:production
```

The production-preview suite uses Vite Preview on `127.0.0.1:5185`, tests
desktop Chromium and Pixel 5 Chromium, and does not rebuild `dist/`. CI
performs the build with these placeholder values before invoking the suite.
Smoke fixtures intercept Auth/API requests and cover a nested authenticated
route with a full page reload, password recovery routes, static asset loading,
and client-side handling of an unknown route. A unit test also locks the
Vercel rewrite configuration. These local checks do not execute on Vercel;
after the staging deployment, directly open and refresh `/dashboard`,
`/transactions/list`, `/login`, `/forgot-password`, and `/reset-password`,
verify static assets and response security headers, and confirm an unknown
route renders the client-side not-found page. No staging URL is currently
available to run these checks against. Never substitute production credentials
or a live service in local tests.

## Environment and API routing

See [Development](development.md) for the complete variable table and
[Security](security.md) for the browser-visible configuration boundary. In a
deployed build:

- `VITE_APP_URL` must be the exact public frontend origin used by Supabase
  recovery/signup redirects.
- `VITE_API_URL` must point to a trusted backend origin or to a same-origin
  reverse-proxy path. The Vite development proxy is not configured by `vite
preview` or by a production host.
- `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` must refer to the intended
  project. The anon/publishable key is public; do not use a service-role key.
- `VITE_FEATURE_SIGNUP=false` is required for the private beta UI, and public
  registration must separately be disabled in Supabase project settings.

Use HTTPS for browser, API, and Auth traffic. No live project or production
origin has been configured or verified in this repository. The repeatable
evidence record and remaining release blockers are documented in
[Staging Verification](staging-verification.md).

## Hosting and operational checklist

Before deploying, select and document the host-specific implementation for:

- HTTPS/TLS, trusted domains, and secure response headers (including CSP,
  HSTS, framing, MIME-sniffing, Referrer-Policy, and Permissions-Policy).
- Exact API origin/reverse proxy, CORS expectations, and private backend
  connectivity.
- SPA route fallback and asset/index cache policy. Hashed assets may use
  long-lived immutable caching; HTML must revalidate so releases pick up new
  bundles. Vercel fallback routing is configured in `vercel.json`, but these
  cache policies and actual staging behavior still require verification.
- Source-map publication. `vite.config.ts` does not enable Vite build
  sourcemaps; verify the generated artifact and host/CDN do not expose maps
  before release. No external publication policy is configured.
- Private-beta Supabase signup restrictions and existing-user sign-in,
  recovery, redirect, and password-update flows.
- Production API availability, monitoring, error reporting, backups/rollback
  coordination with the backend, and incident ownership.
- Storybook is built for an isolated Vercel project using
  `npm run build-storybook:vercel`, Framework Preset **Other**, and Output
  Directory `.vercel/output`. The generated Build Output API configuration
  owns Storybook headers and static-file routing; do not add its headers to
  root `vercel.json`, which is shared with the application project.
- Keep the application Vercel project on its existing SPA configuration and
  application output (`dist`). Do not change its root directory, output
  directory, or route configuration when configuring Storybook.
- After configuring the Storybook project, redeploy and verify the response
  headers on `/`, a representative `/?path=/story/...` story, and a
  `/?path=/docs/...` Docs page. Confirm stories and Docs render, preview
  interactions work, CSP reports no required resources blocked, and the
  application project's SPA rewrite and response headers are unchanged. No
  deployed URL or response has been independently verified yet.

The related backend production security checklist remains open at
[bastiegag/dwmc-api#2](https://github.com/bastiegag/dwmc-api/issues/2),
recreated from
[bastiegag/dwmc-api-legacy#62](https://github.com/bastiegag/dwmc-api-legacy/issues/62).
Completing frontend documentation does not implement or verify those
deployment controls.

## Release validation

The intended release sequence is:

1. Complete a reviewed development pull request into `staging` using Squash and
   merge. Require the existing CI checks to pass.
2. When staging deployment is implemented, verify its frontend, API,
   authentication, static assets, SPA routes, response headers, and relevant
   user flows against the staging Supabase project. Current staging URLs are
   not available; do not treat this step as completed until they are recorded
   and tested.
3. Review a release pull request from `staging` to `main`. Confirm required CI
   checks, staging acceptance, dependency/security findings, release notes,
   and any database migration plan. Merge with **Create a merge commit**.
4. For a production release, build and deploy the reviewed `main` commit using
   production-specific configuration only after the production infrastructure
   and approval process are in place. Verify the deployed app, API,
   authentication, core flows, and monitoring.
5. Once the release process is approved, assign a Semantic Version (SemVer)
   tag to the release commit and publish corresponding GitHub Release notes.
   Pre-release versions such as `v1.0.0-beta.1` must be explicitly approved.
   There is currently no tag or release automation.

Database migrations are a separately reviewed operation, not an incidental
step in starting or replacing the backend runtime. Verify backups, migration
compatibility, execution target, and rollback/forward-fix plan before applying
any migration. The API repository documents its local migration workflow;
that workflow does not apply migrations to a remote database.

## Rollback

No production deployment or rollback procedure has been tested. When hosting
is configured, the release owner must retain the previously approved frontend
artifact and backend deployment, document service-specific recovery access,
and rehearse rollback before production use. Build-time frontend configuration
is embedded in the artifact, so rollback must restore a known-good artifact
with its matching API and Supabase configuration—not merely rebuild an old
commit with current environment variables.

For an incident, stop further rollout, identify the last known-good frontend
and backend versions, and restore those versions using the host's reviewed
rollback mechanism. Coordinate the rollback with database schema and API
compatibility; do not assume an applied migration can safely be reversed.
Prefer a reviewed forward fix when restoring code would be incompatible with
persisted data. Restore database backups only under an explicit recovery plan
that accounts for data loss and user impact. Verify authentication, API
connectivity, core flows, and monitoring after recovery, then record the
incident and follow-up work.

The package is currently private at `0.1.0`; `v1.0.0-beta.1` remains a planned
SemVer pre-release target. This documentation does not change versions, create
tags, publish releases, or configure deployment automation.

See [Releasing](RELEASING.md) for the CI quality gate and the
[performance guide](performance.md) for the production bundle and smoke-test
evidence.
