# Deployment and Release

## Current status

The frontend is local-first V1. `staging` is the GitHub default branch and
integration branch; `main` is reserved for stable production releases. The
repository now contains an opt-in GitHub Actions workflow for prebuilt Vercel
application and Storybook deployments. The maintainer confirms that manual
GitHub Actions deployments succeeded for both projects, REST deployment
inspection and smoke tests passed, and the Storybook domain is associated with
staging. The maintainer also confirms the corrected single-line Ignored Build
Step command is configured in both Vercel projects and Vercel PR previews
succeeded after that change. The GitHub repository variable
`VERCEL_GHA_DEPLOY_ENABLED` is set to `true`. Issue #14 records successful
automatic deployment run
[#51622475384](https://github.com/bastiegag/dwmc-client/actions/runs/51622475384)
for the exact staging SHA
[`fab3b2d33253bd0050b09af8a1109bf046988689`](https://github.com/bastiegag/dwmc-client/commit/fab3b2d33253bd0050b09af8a1109bf046988689);
both app and Storybook jobs reported that SHA, their expected identities and
domains, and passing smoke tests. The maintainer also confirmed that no
duplicate native Vercel deployments occurred. This evidence is specific to
that SHA; it is not evidence for a different release candidate. This update
does not change remote settings. Local addresses such as `http://localhost:5182`
(frontend) and `http://localhost:3000` (API) are development-only, not staging
URLs.

The repository has a `vercel.json` SPA rewrite, but that file alone does not
configure a Vercel project, domain, environment variables, or deployment.
There is no verified Render deployment, public API origin, or repository
Storybook publishing job. The maintainer confirms the Storybook staging domain
is configured and its deployment smoke tests passed; the literal URL is not
recorded here. Separate staging and production Supabase projects have not been
verified. Do not infer deployed infrastructure from a successful build or
from the presence of provider-specific routing configuration.

| Capability                    | Intended strategy                                               | Status                                                                                                                                        |
| ----------------------------- | --------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| Frontend development branches | Vercel Git Preview deployments                                  | Maintainer confirms PR previews succeeded after the corrected Ignored Build Step command was configured.                                      |
| Frontend staging              | GitHub Actions prebuilt deployment to Vercel Preview            | Manual deployment passed; automatic run #51622475384 passed for SHA fab3b2d33253bd0050b09af8a1109bf046988689 only.                            |
| Backend staging               | Render deployment after successful CI                           | Planned; no verified Render service or public API URL.                                                                                        |
| Supabase                      | Separate staging and future production projects                 | Planned; project separation and redirect settings are not verified.                                                                           |
| Database migrations           | Reviewed and applied separately from backend runtime deployment | Required deployment boundary; remote migration automation is not configured.                                                                  |
| Production release            | Manual GitHub Actions deployment from validated `main`          | Read-only release preview implemented; protected Environment, targets, and production checks are not verified.                                |
| Versioning                    | Semantic version, Git tag, and GitHub Release                   | Preview only; no tag or release workflow has created a release.                                                                               |
| Storybook                     | Separate public Vercel project                                  | Manual deployment, REST inspection, and smoke tests passed; its staging domain is configured and PR previews succeeded after the rule change. |

The workflow deliberately does not provision remote infrastructure. The
maintainer-confirmed results establish manual staging runs, PR previews, and
one successful automatic run for the exact SHA above. Do not generalize that
run to another SHA or to production. Production infrastructure remains
unverified.

## GitHub Actions Vercel deployment workflow

`.github/workflows/vercel-deploy.yml` keeps the existing CI workflow and
required status-check names unchanged. Its deployment jobs run only after
the workflow verifies that the exact full commit SHA is still the tip of the
authorized branch and that the push-triggered CI, Playwright, and CodeQL jobs
all succeeded for that revision. It never deploys a pull-request head. The
revision check runs again immediately before artifact deployment. A bounded
wait allows independent required push workflows to finish; stale revisions,
failed checks, wrong branches, and missing configuration fail closed.

The application and Storybook deploy in separate jobs. Each checks out the
trusted deployment scripts from `staging` and the validated source revision
into a separate directory. `npm ci` and all project build scripts run without
Vercel deployment credentials. The application pulls only its selected Vercel
environment, verifies the pulled browser configuration against GitHub
Environment values, and uses `vercel build`. Storybook uses
`npm run build-storybook:vercel`; its Build Output API configuration retains
the CSP and headers described in [Storybook](storybook.md). Both jobs deploy
the already-built `.vercel/output` with the pinned Vercel CLI **69.10.0** from
the isolated `tools/vercel` package and committed lockfile; source is not sent
for a Vercel-side rebuild. Both the normal CI job and each deployment job run
`npm ci --prefix tools/vercel` followed by a blocking
`npm audit --prefix tools/vercel`. In deployment jobs these steps complete
before any Vercel token is added to a step environment. A failed install,
version check, or audit prevents pull, build, and deploy steps from running.
The jobs target the existing projects directly through `VERCEL_ORG_ID` and
`VERCEL_PROJECT_ID`; application and Storybook each map their distinct project
variable into `VERCEL_PROJECT_ID`. They do not run `vercel link`.

### Vercel CI project targeting and the staging link failure

The first manual staging deployment stopped at `vercel link` with
`Retrieving project… Error: Could not retrieve Project Settings.` That step
performed an unnecessary project-link/settings lookup before the deployment
could use the configured project identifiers. Vercel's [CI/CD documentation](https://vercel.com/docs/cli/deploying-from-cli#deploying-from-a-ci/cd-pipeline)
and [global options reference](https://vercel.com/docs/cli/global-options#project)
document `VERCEL_ORG_ID` together with `VERCEL_PROJECT_ID` as the CI project
selection mechanism; linking is not required. The [project selection
precedence](https://vercel.com/docs/cli/global-options#project) is command
`--project` flag, then `VERCEL_PROJECT_ID`, then `.vercel/project.json`. The
workflow therefore removes `vercel link` and command-level project/scope
overrides, so `pull`, `build`, `deploy`, and `promote` all use the selected job
environment's IDs. The direct deployment API read is separately scoped with
the configured team ID and the same project-scoped token. If Vercel rejects a
CLI command or API read, the job still fails; this change does not broaden
token permissions or mask project access errors.

Before pulling or building, each job verifies that `VERCEL_PROJECT_ID`
matches its app- or Storybook-specific GitHub Environment variable and prints
only the selected environment, organization ID, and project ID. These
identifiers are not credentials. The deployment script rechecks the mapping,
then parses only the deployment ID and URL from `vercel deploy --json`. The
pinned `@vercel/cli-support@69.10.0` source shows that its `inspect --json`
renderer projects a limited CLI view: it omits `ownerId`, `projectId`, and
deployment `meta`, and renders a null Preview target as the string `"preview"`.
Those CLI fields therefore cannot establish deployment identity.

The deployment script instead polls Vercel's authenticated
[`GET /v13/deployments/{idOrUrl}` API](https://vercel.com/docs/rest-api/deployments/get-a-deployment-by-id-or-url)
for the exact ID returned by deployment creation. It sends the project-scoped
token as a bearer header and `teamId=VERCEL_ORG_ID` plus
`withGitRepoInfo=true` as query parameters. The owner response must report the
exact deployment ID, project ID, owner ID, URL, target, readiness state, and
runner-stamped `meta.githubCommitSha`; a returned Git source SHA is also
cross-checked. Missing identity fields fail closed rather than falling back to
configured values. Vercel's API represents a Preview deployment with
`target: null` (and can report `staging` for a staging alias); production must
report `target: "production"`. The deployment artifact and job summary record
the actual IDs, target, status, commit, and assigned aliases. Before success,
the API must confirm `aliasAssigned: true` and include the exact expected
domain. API reads have bounded retries only for transient network/HTTP errors,
and their timeout covers response-body consumption. API response bodies,
tokens, and protection-bypass values are never included in reports.

#### Inspection verification record

- **Source/API contract:** inspected the pinned `vercel@69.10.0` launcher and
  `@vercel/cli-support@69.10.0` JSON renderer, and checked Vercel's documented
  deployment lookup schema. The CLI renderer's narrow fields explain why it
  cannot establish owner/project/commit identity; Vercel's owner-authenticated
  API response is now the source for those checks. The Vercel launcher can
  select a platform-native binary, so deployment verification does not depend
  on the CLI's inspection formatting.
- **Automated local validation:** `npm run test:vercel-deploy` passed (55
  tests), including the read-only release preview cases. `npm run validate`
  passed formatting, lint, dependency checks, type-check, 311 Vitest files /
  1,760 tests, deployment regressions, app build, and Storybook build.
  Synthetic executable tests cover app and Storybook paths, REST request
  identity/scope, missing or mismatched fields, null Preview target handling,
  rate limits, authentication failures, body timeouts, terminal states,
  aliases, production promotion, and release-preview evidence. These tests
  make no Vercel requests and create no deployments.
- **Deployed verification (maintainer-confirmed):** manual GitHub Actions
  deployments succeeded for both the application and Storybook. REST
  deployment inspection and smoke tests passed for both; the Storybook domain
  is associated with staging. The corrected single-line Ignored Build Step
  command is configured in both projects, and PR previews succeeded after the
  change.
- **Automatic staging verification:** issue #14 records successful run
  [#51622475384](https://github.com/bastiegag/dwmc-client/actions/runs/51622475384)
  for exact SHA
  [`fab3b2d33253bd0050b09af8a1109bf046988689`](https://github.com/bastiegag/dwmc-client/commit/fab3b2d33253bd0050b09af8a1109bf046988689).
  Revision validation and both deployment jobs succeeded; the maintainer
  confirmed the expected projects/domains, smoke tests, and no duplicate
  native deployments. This is evidence only for that revision, not a standing
  acceptance of another staging or production SHA.

### Vercel CLI dependency audit and overrides

The latest stable CLI release checked for this change is **69.10.0** (Node.js
`>=22`). Upgrading from **69.9.0** to 69.10.0 alone did **not** resolve the
critical advisory: its resolved dependency tree still contains `tar@7.5.11`
through `vercel@69.10.0` -> `@vercel/cli-support@69.10.0` ->
`@vercel/container@39.0.1` (also through
`@vercel/backends` -> `@vercel/nft` -> `@mapbox/node-pre-gyp`). The critical
GitHub Advisory [GHSA-23hp-3jrh-7fpw](https://github.com/advisories/GHSA-23hp-3jrh-7fpw)
(CVE-2026-59873) affects `tar` versions `<=7.5.18`; its patched release is
`7.5.19`. The CLI 69.10.0 tree also had later `tar` advisories whose patched
release is `8.0.2` or newer. Before overrides, `npm audit` reported 32
vulnerabilities: 1 critical, 21 high, and 10 moderate.

The isolated tool package therefore pins the official CLI at 69.10.0 and uses
explicit npm overrides for the audited transitive packages. The `tar` override
is `8.2.0`, covering both the critical advisory and the newer `tar` advisories;
other overrides move affected parser, URL, YAML, glob, semver, and TOML
dependencies to patched releases. Major-version overrides are limited to
transitive packages where no patched compatible-major version exists. Keep
these overrides only while the lockfile audit is clean and the Vercel command
checks pass. `npm audit --prefix tools/vercel` on the committed lockfile
currently reports zero vulnerabilities. The exact package pins and overrides
are recorded in [`tools/vercel/package.json`](../tools/vercel/package.json)
and [`tools/vercel/package-lock.json`](../tools/vercel/package-lock.json).
The application lockfile audit is not a substitute for this isolated tooling
audit.

The workflow records a SHA-256 digest of the local Build Output API tree,
requested and Vercel-reported commit SHAs, deployment ID and target,
configured and inspected Vercel organization/project IDs, domain assignment,
and individual smoke results in a redacted job summary and a 30-day result
artifact. The digest identifies the artifact prepared on the runner; Vercel
does not provide a matching served-artifact digest in this workflow, so the
digest is not a byte-for-byte remote attestation.

### GitHub Environments and required values

Create GitHub Environments named exactly `staging` and `production`. Configure
**Deployment branches and tags** so only `staging` can deploy to the staging
Environment and only `main` can deploy to production. Require appropriate
reviewers for production. These settings are manual release controls and are
not created by this repository change.

Set the following in **each** Environment; staging and production values must
be independent:

| Name                                 | Type                               | Purpose                                                                                                                                                               |
| ------------------------------------ | ---------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `VERCEL_TOKEN_APP`                   | Secret                             | Project-scoped token for the application Vercel project.                                                                                                              |
| `VERCEL_TOKEN_STORYBOOK`             | Secret                             | Separate project-scoped token for the Storybook project.                                                                                                              |
| `VERCEL_PROTECTION_BYPASS_APP`       | Secret, when protection is enabled | App-only Protection Bypass for Automation value for smoke requests.                                                                                                   |
| `VERCEL_PROTECTION_BYPASS_STORYBOOK` | Secret, when protection is enabled | Storybook-only Protection Bypass for Automation value.                                                                                                                |
| `VERCEL_ORG_ID`                      | Variable                           | Vercel account/team ID owning both projects.                                                                                                                          |
| `VERCEL_PROJECT_ID_APP`              | Variable                           | Application project ID; the app job maps it to the Vercel CLI's `VERCEL_PROJECT_ID`.                                                                                  |
| `VERCEL_PROJECT_ID_STORYBOOK`        | Variable                           | Separate Storybook project ID; the Storybook job maps it to the Vercel CLI's `VERCEL_PROJECT_ID`.                                                                     |
| `APP_EXPECTED_URL`                   | Variable                           | Intended HTTPS app deployment/domain URL for this Environment.                                                                                                        |
| `APP_EXPECTED_VITE_APP_URL`          | Variable                           | Exact `VITE_APP_URL`; its origin must match `APP_EXPECTED_URL`.                                                                                                       |
| `APP_EXPECTED_API_URL`               | Variable                           | Exact `VITE_API_URL` and expected staging/production API origin. Must be absolute HTTPS.                                                                              |
| `APP_EXPECTED_SUPABASE_URL`          | Variable                           | Exact `VITE_SUPABASE_URL` and expected Supabase Auth URL. Must be absolute HTTPS.                                                                                     |
| `APP_EXPECTED_VITE_SIGNUP`           | Variable                           | Exact approved `VITE_FEATURE_SIGNUP` value (`false` for the private beta).                                                                                            |
| `APP_FORBIDDEN_API_URL`              | Variable                           | Other environment API URL; when configured it must not appear in compiled assets. Optional for staging until production is provisioned; required for production.      |
| `APP_FORBIDDEN_SUPABASE_URL`         | Variable                           | Other environment Supabase URL; when configured it must not appear in compiled assets. Optional for staging until production is provisioned; required for production. |
| `STORYBOOK_EXPECTED_URL`             | Variable                           | Intended HTTPS Storybook domain for this Environment.                                                                                                                 |

Separately, the maintainer confirms `VERCEL_GHA_DEPLOY_ENABLED=true` is
configured as a GitHub repository variable, not a secret. This enables the
automatic staging trigger, but does not establish that an automatic deployment
has succeeded.

The Vercel Preview environment must have a `staging` branch-specific
configuration, including its own `VITE_APP_URL`, API URL, Supabase URL,
public anon key, and Signup flag. The production project environment must
contain its own corresponding values. The workflow checks the pulled app
variables before build, and the deployment smoke test verifies that compiled
JavaScript/CSS contain the expected API/Auth URLs. It checks each configured
opposite-environment URL independently and rejects it if it appears in the
compiled application. Until production is provisioned, staging may omit
`APP_FORBIDDEN_API_URL` and/or `APP_FORBIDDEN_SUPABASE_URL`; the deployment
result and job summary explicitly mark each unavailable check as
`not-performed`, including the missing variable name. This is a reported
coverage limitation, not a successful isolation check. Production app
deployments require both opposite-environment URLs and fail before invoking
the Vercel CLI if either is absent. Staging still requires its expected API
and Supabase Auth URLs. Unknown `VITE_*` values and a Supabase JWT with the
`service_role` claim fail the build/deploy gate. No anon key, private
environment value, deployment token, or bypass secret is written to a report.

Vercel tokens are personal access tokens. Use a separate token scoped to one
project for each Vercel project, with an expiration and an owner who can
rotate/revoke it. Vercel project scoping restricts the resource boundary but
does not provide per-command permissions; a project-scoped token can read and
write within that project. Do not use Full Account or team-wide tokens unless
the Vercel account requires them and the maintainer explicitly accepts the
larger blast radius. Vercel organization and project IDs are identifiers, not
secrets. The job's `GITHUB_TOKEN` is limited to `contents:read`, `checks:read`,
and `actions:read`. No deployment secret is available to pull-request
workflows or project build scripts.

Protection bypass values, if needed, are created in each Vercel project's
Deployment Protection settings for **Protection Bypass for Automation**.
They remain separate from the Vercel API tokens, are sent only as an HTTP
header to that project's HTTPS deployment, and are never put in a URL, CLI
argument, summary, or report. Do not disable Deployment Protection to make a
smoke test pass. If no bypass secret is provisioned, a protected deployment
smoke request fails safely.

### Trigger and environment behavior

- **Automatic staging:** after a successful push-triggered CI run on
  `staging`, and only when the repository variable
  `VERCEL_GHA_DEPLOY_ENABLED` is exactly `true`. The maintainer confirms it is
  currently set to `true` as a repository variable. Issue #14 records one
  successful automatic deployment for the exact SHA listed above.
- **Manual staging:** use `workflow_dispatch` on `staging`, choose `staging`,
  and enter the full current `staging` tip SHA. This path is independent of the
  repository activation variable.
- **Production:** use `workflow_dispatch` on `main`, choose `production`, and
  enter the full current `main` tip SHA. It is never automatically deployed.
  The protected GitHub Environment, branch restriction, configured project
  IDs/URLs, and production Vercel settings must exist or the job fails before
  deployment.
- Staging builds with Vercel **Preview** settings fetched specifically for the
  `staging` Git branch. Production builds with Vercel **Production** settings,
  creates a staged production deployment with domain assignment skipped,
  smoke-tests its unique URL, and only then promotes that same staged
  production deployment. It never promotes a Preview artifact to Production.
- Staging's branch metadata permits Vercel's configured `staging` branch
  domain to be assigned to the Preview deployment. The script verifies that
  the exact configured domain is assigned before reporting success.
- Production is protected by GitHub Environment reviewers and the `main`
  branch gate. Verify Production Vercel domains, project settings, Preview
  isolation, and Vercel Git production behavior before enabling this path.

Deployment creation and promotion are mutating operations and are never
retried after an error or timeout. If Vercel's response is ambiguous, reconcile
the existing deployment before considering another run; never blindly
resubmit. Safe API inspection reads and smoke-test GET requests have explicit
bounded timeouts and bounded retries; permanent HTTP failures are not retried.
Workflow concurrency prevents overlapping deployment runs for the same target
environment; a new branch-tip check prevents a queued or slow run from
deploying a stale commit.

#### Reconcile an existing deployment without creating a duplicate

When deployment creation succeeded but verification failed, do not rerun the
deployment job. Use the deployment ID in the job output/report if available.
If the CLI response was lost, locate the existing deployment in the correct
Vercel project's Deployments page using the requested full commit SHA and
`githubCommitRef` metadata; record its ID before proceeding. With the
project-scoped token already available to an authorized operator, the
read-only equivalent is:

```bash
node --input-type=module <<'NODE'
const { DEPLOYMENT_ID, VERCEL_ORG_ID, VERCEL_TOKEN } = process.env
if (!DEPLOYMENT_ID || !VERCEL_ORG_ID || !VERCEL_TOKEN) {
  throw new Error('Set DEPLOYMENT_ID, VERCEL_ORG_ID, and VERCEL_TOKEN in the local environment.')
}
const url = new URL(
  `https://api.vercel.com/v13/deployments/${encodeURIComponent(DEPLOYMENT_ID)}`,
)
url.searchParams.set('teamId', VERCEL_ORG_ID)
url.searchParams.set('withGitRepoInfo', 'true')
const response = await fetch(url, {
  headers: { accept: 'application/json', authorization: `Bearer ${VERCEL_TOKEN}` },
  signal: AbortSignal.timeout(15_000),
})
if (!response.ok) throw new Error(`Vercel deployment lookup returned HTTP ${response.status}.`)
const deployment = await response.json()
console.log(JSON.stringify({
  id: deployment.id,
  ownerId: deployment.ownerId,
  projectId: deployment.projectId,
  url: deployment.url,
  readyState: deployment.readyState,
  target: deployment.target,
  commit: deployment.meta?.githubCommitSha ?? deployment.gitSource?.sha ?? null,
  aliasAssigned: deployment.aliasAssigned,
  aliases: deployment.alias ?? [],
}, null, 2))
NODE
```

Do not paste a token into the command, URL, issue, or workflow log. Confirm
the reported owner/project/deployment IDs, commit, `readyState`, Preview or
production target, `aliasAssigned`, and exact intended domain against the
selected GitHub Environment before deciding next steps. A 401/403 or omitted
owner-only fields is a verification failure, not a reason to weaken token
scope or retry deployment creation.

### Safe cutover and previews

The maintainer confirms that the corrected single-line Ignored Build Step
command is configured in both Vercel projects and that Vercel PR previews
succeeded after the change. The repository variable
`VERCEL_GHA_DEPLOY_ENABLED` is set to `true`. The automatic workflow succeeded
for the exact staging SHA recorded above. Do not reuse that result as evidence
for another revision or for production; require exact-SHA verification for
each candidate:

1. Provision and verify the two projects, branch/environment variables,
   protected GitHub Environments, project-scoped tokens, URLs, and optional
   per-project bypass secrets. Confirm the current settings and preserve
   domains, Vercel Deployment Protection, and PR previews.
2. Keep the existing Vercel Git deployment settings enabled. After the workflow
   has merged to `staging`, manually dispatch the workflow for the exact
   current `staging` tip. A `workflow_dispatch` does not create a Git push, so
   it does not duplicate the provider deployment triggered by the merge.
   Review both job summaries and result artifacts; independently confirm
   Vercel target, SHA, deployment ID, assigned staging domains, HTTPS, app
   routes/assets, expected API/Auth values, and Storybook CSP/headers and story
   rendering. Resolve any protection issue through an authorized
   project-specific bypass secret, not by weakening protection.
3. The maintainer confirms that this corrected single-line **Ignored Build
   Step** command is configured in both Vercel projects:

    ```sh
    if [ -n "${VERCEL_GIT_PULL_REQUEST_ID:-}" ]; then exit 1; elif [ "${VERCEL_GIT_COMMIT_REF:-}" = "staging" ] || [ "${VERCEL_GIT_COMMIT_REF:-}" = "main" ]; then exit 0; else exit 1; fi
    ```

    Vercel treats exit 0 as skip and exit 1 as continue. The maintainer confirms
    that Vercel PR previews succeeded after this rule was configured. Do not
    use `git.deploymentEnabled: false`, which would suppress the previews this
    transition must preserve.

4. The maintainer confirms the repository variable
   `VERCEL_GHA_DEPLOY_ENABLED=true` is configured. Future successful
   post-merge staging CI runs should trigger the validated prebuilt deployment
   workflow. For each candidate, verify its source SHA, app and Storybook
   projects, domains, and smoke results. Do not dispatch an extra deployment
   just to repeat already successful evidence.
5. Keep automatic production deployment disabled. Provision and protect
   production separately; test a manual `main` deployment and rollback under
   the production release procedure before approving production use.

#### Restore provider deployments if cutover fails

If the tooling installation, CLI version assertion, or npm audit fails, the
deployment jobs stop before any Vercel credentials are exposed. Keep
`VERCEL_GHA_DEPLOY_ENABLED` unset or `false` and leave the existing Vercel Git
deployment configuration unchanged until the audit is clean again.

If the provider branch deployments have already been skipped and the Actions
path must be withdrawn, first set `VERCEL_GHA_DEPLOY_ENABLED` to `false` or
remove it. Restore the previous Vercel **Ignored Build Step** behavior (remove
the staging/main skip rule or configure those branches to continue building)
while preserving the explicit PR-preview behavior. Verify the setting in both
projects, then use a reviewed, validated staging push or rollback commit to
trigger the restored provider path and confirm its deployment. Do not dispatch
another Actions deploy while reconciling an ambiguous Vercel create request;
inspect Vercel for the requested commit and deployment ID first.

Preserve Vercel Git pull-request previews: the Actions workflow does not run
for PR events, and the Ignored Build Step exception above allows those Vercel
Git deployments to continue without consuming production credentials or
domains. Do not configure the Storybook project to use the application's
root SPA output; Storybook's separate Build Output API output owns its routes
and security headers.

`package.json` declares the package `private` at version `0.1.0`. No version
bump, tag, or release is created by this guide.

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
routes. That application project configuration also sets HSTS,
`X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, and
`Permissions-Policy`; the deployment smoke test verifies their deployed
responses. It does not define an application CSP.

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
- `VITE_API_URL` must point to the expected trusted backend origin. The
  deployment workflow requires an absolute HTTPS URL; the Vite development
  proxy and same-origin path examples are local-only, not Vercel API routing.
- `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` must refer to the intended
  project. The anon/publishable key is public; do not use a service-role key.
- `VITE_FEATURE_SIGNUP=false` is required for the private beta UI, and public
  registration must separately be disabled in Supabase project settings.

Use HTTPS for browser, API, and Auth traffic. No live project or production
origin has been configured or verified in this repository. The repeatable
evidence record and remaining release blockers are documented in
[Staging Verification](staging-verification.md).

## Hosting and operational checklist

Before accepting deployment, verify the host-specific implementation for:

- HTTPS/TLS, trusted domains, and secure response headers. Application HSTS,
  framing, MIME-sniffing, Referrer-Policy, and Permissions-Policy are declared
  in `vercel.json`; the application CSP remains a separate review item.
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
  headers on `/`, `/index.json`, and a representative `iframe.html?id=...`
  story. Confirm stories and Docs render, preview
  interactions work, CSP reports no required resources blocked, and the
  application project's SPA rewrite and response headers remain as intended.
  The workflow performs HTTP checks for the entry point, story index, iframe,
  an asset, and response headers; browser interactivity and Docs rendering
  still require manual staging verification. No deployed URL or response has
  been independently verified yet.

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
2. Verify the exact candidate staging deployment and its source SHA. Issue
   #14 records staging acceptance only for SHA
   `fab3b2d33253bd0050b09af8a1109bf046988689`; it does not establish evidence
   for later revisions. Separately validate the frontend, API, authentication,
   static assets, SPA routes, response headers, and relevant user flows
   against the staging Supabase project.
3. Review a release pull request from `staging` to `main`. Confirm required CI
   checks, exact-SHA staging acceptance, dependency/security findings,
   backend contract evidence, release notes, and any separately reviewed
   database migration plan. Merge with **Create a merge commit**. Use the
   read-only release preview in [Releasing](RELEASING.md) to inspect the
   resulting current `main` merge SHA; it must not be treated as a release or
   deployment approval.
4. For a production release, use the protected, manual GitHub Actions
   production path for the successful current `main` commit after production
   infrastructure and approval are in place. Verify the deployed app, API,
   authentication, core flows, monitoring, and rollback. Production automation
   and production infrastructure have not been provisioned or verified.
5. Once the release process and deployment acceptance are approved, assign a
   SemVer tag to the release commit and publish corresponding GitHub Release
   notes. There is currently no tag or release automation.

The read-only release preview does not gate the existing manual production
path in `vercel-deploy.yml`: an authorized dispatch on `main` remains a
separate deployment route. Before production, every deployment path,
including direct dispatch, must enforce the same protected approval and
release prerequisites. Those prerequisites include backend contract
validation, isolated application and Storybook projects/credentials/domains,
exact prebuilt artifact identity, production signup and API/Auth isolation,
HTTPS and security headers, production smoke tests, duplicate-deployment
prevention, and independent recovery if only one project deploys. Never
promote a Preview artifact to Production.

Database migrations are a separately reviewed operation, not an incidental
step in starting or replacing the backend runtime. Verify backups, migration
compatibility, execution target, and rollback/forward-fix plan before applying
any migration. The API repository documents its local migration workflow;
that workflow does not apply migrations to a remote database.

## Rollback

No production deployment or rollback has been tested. For Vercel, the
operator should use the project Deployments page or the documented Vercel
rollback/instant-rollback operation to reassign production domains to the
last known-good production deployment; verify that it belongs to the intended
project and environment first. Roll back the application and Storybook
projects independently. Do not rebuild an old commit with today's variables:
build-time configuration is embedded in the artifact. Retain the previous
approved artifact/deployment and matching API and Supabase configuration,
document recovery access, and rehearse rollback before production use.

For an incident, stop further rollout, identify the last known-good frontend
and backend versions, and restore those versions using the host's reviewed
rollback mechanism. Coordinate the rollback with database schema and API
compatibility; do not assume an applied migration can safely be reversed.
Prefer a reviewed forward fix when restoring code would be incompatible with
persisted data. Restore database backups only under an explicit recovery plan
that accounts for data loss and user impact. Verify authentication, API
connectivity, core flows, and monitoring after recovery, then record the
incident and follow-up work.

The package is currently private at `0.1.0`. This documentation does not
change versions, create tags, publish releases, or modify remote deployment
automation or settings.

See [Releasing](RELEASING.md) for the CI quality gate and the
[performance guide](performance.md) for the production bundle and smoke-test
evidence.
