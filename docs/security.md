# Frontend Security

This guide describes the frontend's security boundary and preserves the
results and limitations of the completed read-only security audit. It is not
a production security certification.

## Audit record

The audit reviewed `main` at
[`95e6828b5be31f4bbd84f1e2d244aae3ffdf2b42`](https://github.com/bastiegag/dwmc-client-legacy/commit/95e6828b5be31f4bbd84f1e2d244aae3ffdf2b42)
on 2026-12-16. It found **no
confirmed exploitable frontend vulnerability**. `npm audit` and
`npm audit --omit=dev` each reported zero vulnerabilities, and the reviewed
security-focused tests passed (26 files, 162 tests).

One conditional **Medium** private-beta risk remains: if public registration
is enabled in the selected Supabase project, a user can submit signup requests
directly to Supabase even when the frontend flag is off. The project setting
was not inspected, so this is not a confirmed deployed vulnerability. The
audit's required release action is to verify the project-level restriction
and test existing-user login, password recovery, and password updates.

The full audit found no confirmed token leakage, unsafe HTML injection, or
cross-user authorization issue in the reviewed frontend. These conclusions
apply to the audited revision and source scope; they do not establish the
security of a live Supabase project, backend deployment, or production host.

## Trust boundaries

- **Frontend:** renders user experience and performs usability validation. A
  route guard or feature flag is not an authorization boundary.
- **Supabase Auth:** owns browser sign-in, signup, session, recovery, and
  password update flows. Its project settings must enforce registration policy.
- **Backend API:** validates bearer tokens, authorizes access to user-owned
  resources, validates requests, and owns financial calculations. The
  frontend must not use Supabase tables for application data.
- **Hosting and network:** must provide HTTPS and appropriate response
  security headers and must route API traffic only to a trusted backend.

See the [backend API contract](https://github.com/bastiegag/dwmc-api/blob/main/docs/api.md)
and [backend architecture](https://github.com/bastiegag/dwmc-api/blob/main/docs/architecture.md)
for backend-owned controls.

## Authentication and user data

The shared Supabase browser client owns session management. Auth state is
synchronized into the `auth` TanStack Query key. Protected routes wait for
session initialization and redirect anonymous users to `/login`; this is
navigation behavior only. The API client reads the current session and adds
its access token to `Authorization: Bearer ...`; feature code must not read
tokens or attach auth headers itself.

On logout or a change of authenticated user, the app removes user-specific
domain queries while retaining the auth-session query needed by route
resolution. TanStack Query is not persisted to browser storage. Supabase owns
its browser session storage; the app separately stores only the theme
preference, a per-user/per-month last transaction date, and a short-lived
password-recovery callback marker.

The API client converts network failures and backend error envelopes to
`ApiError`. A `401` response triggers Supabase sign-out. Error handling must
not expose tokens, provider internals, or private credentials.

## Signup restriction

`VITE_FEATURE_SIGNUP` defaults to disabled unless its build-time value is
exactly `true`. When disabled, the app hides signup entry points, redirects
anonymous `/signup` navigation to `/login`, and rejects calls through the
frontend signup service. A direct request to Supabase Auth can still create an
account if that project's public registration setting permits it.

For a private beta, keep the frontend flag disabled **and** disable public
signup in the Supabase project. Verify the selected project's behavior outside
production before release; no live project setting was accessed or changed
during the audit. Do not put an administrative service-role key in the
frontend or use it for invitations.

## Browser configuration and injection

Every `VITE_*` value is compiled into code delivered to the browser. The
Supabase anon/publishable key is public client configuration, not a secret.
Never add database URLs, service-role keys, private API credentials, or
deployment secrets to `.env.example`, a Vite build, Storybook, or client
error output.

React escapes rendered text by default. The audit found no confirmed unsafe
HTML/evaluation sink or exploit path in the reviewed user-controlled financial
content. Keep user-provided values in normal React text/attributes and review
any future raw HTML, URL, or DOM sink explicitly.

## Deployment requirements not verified

No production host, served response, or production API origin was available
for review. The Vercel deployment workflow now has source and mocked
regression coverage, but no Vercel project, domain, Environment, or deployed
response was inspected. HTTPS, trusted API routing, application CSP, HSTS,
anti-framing, MIME-sniffing, Referrer-Policy, Permissions-Policy, source-map
publication, and Storybook's deployed policy remain live checks—not verified
controls. `vercel.json` configures application HSTS, anti-framing,
MIME-sniffing, Referrer-Policy, and Permissions-Policy; Storybook's Vercel
Build Output API configures its own CSP and headers. Neither configuration
proves the projects consume the output or serve those headers. An absent CSP
meta tag does not prove that the hosting response lacks a CSP header.

The Storybook CSP sources, justified exceptions, and Vercel project settings
are documented in [Storybook](storybook.md#storybook-deployment-security) and
[Deployment](deployment.md#hosting-and-operational-checklist).

The private-beta deployment checklist is documented in
[Deployment](deployment.md). The related backend deployment-security work is
tracked in [bastiegag/dwmc-api#2](https://github.com/bastiegag/dwmc-api/issues/2),
recreated from
[bastiegag/dwmc-api-legacy#62](https://github.com/bastiegag/dwmc-api-legacy/issues/62).

The repeatable staging verification record, including automated evidence and
outstanding deployment/dashboard checks, is documented in
[Staging Verification](staging-verification.md).

The Vercel deployment workflow keeps project-scoped deployment credentials
and optional project-specific Protection Bypass for Automation secrets in
separate GitHub Environments. Build scripts receive no Vercel deployment
token. Only reviewed HTTPS API/Auth URLs are allowed in app `VITE_*`
configuration; the workflow compares pulled values and compiled assets to
expected and opposite-environment URLs. The smoke checks do not test a
real-user session or Supabase account. Do not report staging authentication,
signup restrictions, recovery redirects, browser storage, or cross-user data
isolation as deployed/verified until the synthetic-account checks in
[Staging Verification](staging-verification.md) are completed by an
authorized operator.

The Vercel CLI is pinned in an isolated, committed tooling lockfile and audited
with `npm audit --prefix tools/vercel` in CI and again in deployment jobs before
any Vercel token is exposed. The npm overrides and the exact `tar` advisory
they address are recorded in
[Deployment](deployment.md#vercel-cli-dependency-audit-and-overrides). A failed
tool audit prevents deployment; do not bypass it or replace the lockfile install
with transient `npx` resolution.

## Audit limitations

The review did not access a live Supabase project, production artifact,
deployed response headers, or production API origin. It did not establish the
private-beta signup setting, transport security, deployed Storybook policy, or
source-map policy. Frontend tests cannot prove these external controls.
Preserve these as explicit release verification items rather than treating
them as solved by the UI flag or audit status.
