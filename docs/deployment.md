# Deployment and Release

## Current status

The frontend is local-first V1. This repository has no selected hosting
provider, production deployment workflow, public API origin, or Storybook
publishing job. GitHub Actions validates code and serves local test builds; it
does not deploy the application. Do not infer a public app or Storybook from
a successful build.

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
route renders the client-side not-found page. Never substitute production
credentials or a live service in local tests.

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
origin has been configured or verified in this repository.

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
- Whether a static Storybook is intended to be public; no Storybook hosting
  configuration exists.

The related backend production security checklist remains open at
[bastiegag/dwmc-api#2](https://github.com/bastiegag/dwmc-api/issues/2),
recreated from
[bastiegag/dwmc-api-legacy#62](https://github.com/bastiegag/dwmc-api-legacy/issues/62).
Completing frontend documentation does not implement or verify those
deployment controls.

## Rollback and beta versioning

The current repository has no automated release, deploy, or rollback workflow.
A hosting owner should retain the previously approved static artifact and
define how to restore it. Build-time configuration is part of the artifact,
and backend API/schema changes require a compatible coordinated rollback plan.
No production rollback procedure has been tested.

If the planned beta is adopted, `v1.0.0-beta.1` is a SemVer pre-release label;
the application package must not be published or tagged until the project
owner explicitly approves the release process. The package is currently
private at `0.1.0`, and this documentation task does not change versions,
create tags, or publish artifacts.

See [Releasing](RELEASING.md) for the CI quality gate and the
[performance guide](performance.md) for the production bundle and smoke-test
evidence.
