# Staging Authentication and Environment Verification

This record implements the repeatable verification boundary for
[`bastiegag/dwmc-client#10`](https://github.com/bastiegag/dwmc-client/issues/10).
It is evidence for the checked source revision and local deterministic test
artifact, not a certification of a deployed environment.

## Verification record

**Recorded:** 2026-12-22  
**Repository:** `dwmc-client`  
**Branch:** `chore/10-validate-staging-security`  
**Test data:** synthetic fixture user and JWT-shaped tokens only; no real
accounts, financial data, credentials, or tokens were used.

### Source-code checks

- Protected routes wait for auth initialization and redirect anonymous users to
  `/login`, preserving the requested path in navigation state.
- Authenticated users are redirected away from anonymous routes; disabled
  `/signup` navigation is redirected to `/login`.
- Logout is owned by Supabase Auth. Auth state changes clear user-specific
  TanStack Query data, and a `401` API response signs out the session.
- Password recovery callbacks are restricted to a recovery callback or
  `PASSWORD_RECOVERY` event. The configured app origin is used for both signup
  confirmation and password recovery redirects.
- `validateEnv` rejects malformed origins and non-HTTPS app, Supabase, or
  absolute API URLs outside loopback development. Relative API paths remain
  supported for same-origin deployments.
- The frontend signup flag defaults to disabled and blocks the signup service
  before a Supabase request. This does not replace the Supabase project's
  public-signup setting.
- Browser storage is limited to the documented theme, remembered transaction
  date, and short-lived recovery marker. Query data is not persisted.
- `VITE_*` configuration is build-time browser-visible configuration; service
  keys, database URLs, and private deployment values are not allowed.

### Automated evidence

Run from the client repository with non-secret values:

```bash
VITE_APP_URL=http://localhost:5185 \
VITE_API_URL=/api/v1 \
VITE_SUPABASE_URL=https://example.supabase.co \
VITE_SUPABASE_ANON_KEY=test-anon-key \
VITE_FEATURE_SIGNUP=false \
npm run test -- src/features/auth/services/authService.test.ts

VITE_APP_URL=http://localhost:5185 \
VITE_API_URL=/api/v1 \
VITE_SUPABASE_URL=https://example.supabase.co \
VITE_SUPABASE_ANON_KEY=test-anon-key \
VITE_FEATURE_SIGNUP=false \
npm run build

npm run test:e2e:production
```

The focused auth tests verify exact signup/recovery redirect origins and reject
insecure non-loopback configuration. The production-preview suite verifies
protected-route redirects, login and authenticated route refresh, logout
protection, recovery routes, disabled signup, static assets, and SPA fallback
using mocked Auth/API responses. These tests do not prove a Vercel, Supabase,
or backend deployment.

The opt-in Vercel deployment workflow additionally verifies that the app's
pulled HTTPS app/API/Auth values match the selected GitHub Environment,
rejects unknown browser-visible `VITE_*` values and a Supabase service-role
JWT, and checks deployed asset origins against expected and opposite-
environment URLs. Its protected route/asset checks are HTTP smoke tests only;
they do not exercise an authenticated browser session or live Supabase
signup/recovery behavior. Run `npm run test:vercel-deploy` for deterministic
mocked coverage; this does not complete the manual staging checks below.

## Deployment checks still required

The following checks require authorized access to the actual staging and
representative Preview deployments. No staging URL, Vercel project, or
Supabase dashboard access was available in this verification record, so these
items remain release blockers:

- Record the exact staging frontend, API, and Supabase Auth origins. Open the
  app over HTTPS and confirm browser, API, and Auth requests use HTTPS and only
  those expected origins.
- With a disposable staging identity, verify anonymous access to every
  protected route redirects to login, authenticated navigation works after a
  refresh, logout removes protected content and blocks revisiting it, and a
  second synthetic identity cannot see the first identity's data.
- Verify forgot-password links return only to the intended staging app origin;
  test an invalid/expired link and a valid reset with synthetic credentials.
- In the selected staging Supabase project, confirm public signup is disabled
  when `VITE_FEATURE_SIGNUP=false`, then test the server-side signup response
  directly with a disposable identity. Confirm existing-user login and
  recovery still work. Do not use or record an admin/service-role key.
- Inspect every Vercel Preview URL and alias, including deployment protection,
  and confirm Preview app/API/Auth variables reference staging or isolated
  services rather than production.
- Inspect browser local/session storage and compiled asset responses for the
  deployed app. Confirm there are no passwords, service keys, database URLs,
  access/refresh tokens outside the Auth-managed session, or cross-environment
  service identifiers.
- Confirm Preview and staging do not share production databases, Supabase
  projects, API origins, webhook destinations, or other stateful services.

Record URLs, deployment commit, environment assignment, request-origin
observations, and pass/fail results without copying credentials or tokens.
Backend findings belong in
[`bastiegag/dwmc-api#2`](https://github.com/bastiegag/dwmc-api/issues/2).

## Release decision

Source and deterministic automated checks are covered by this record. Release
approval is **blocked** until the deployment and dashboard checks above are
performed by an authorized operator and their evidence is added here or to the
release record. This issue must remain open until those manual staging checks
are complete.
