# Frontend Performance

This guide records the completed post-PERF-01 laboratory audit and the
current performance architecture. Measurements below are historical evidence
for the audited build, not production field data or a new measurement of every
later commit.

## Audit summary

**Revision:** `main` at
[`f6ccf1978db27ac03044e8459eb4e605295bb205`](https://github.com/bastiegag/dwmc-client-legacy/commit/f6ccf1978db27ac03044e8459eb4e605295bb205). **Result:
PASS** — no confirmed release-blocking performance issues. Finding counts:
P0 0, P1 0, P2 1, Informational 2. PERF-01 is resolved; PERF-02 remains a
non-blocking bundle observation.

## Performance architecture

- `src/app/router/router.tsx` lazy-loads route pages and nested Transactions
  and Budgets views.
- `vite.config.ts` retains an `entriesAware` vendor group for dependencies
  under `node_modules`. Rolldown's `maxSize` subdivision was removed to resolve
  the confirmed PERF-01 production runtime failure; vendor grouping and
  route-level lazy loading remain.
- TanStack Query owns server state, uses a five-minute `staleTime`, retries
  server/network failures up to three times, and does not retry client errors
  or mutations. Feature mutation hooks invalidate dependent query families.
- Transactions History uses backend pagination; it renders the current page
  rather than loading the full transaction collection.
- The production `npm run profile:build` script reports asset counts, raw and
  compressed-size estimates, initial and route static closures, shared vendor
  chunks, and module contributions. Compressed values are estimates, not
  browser transfer measurements. Use identical non-secret Supabase/API build
  values when comparing revisions; missing Supabase build configuration can
  tree-shake the SDK and make a comparison invalid.

## Bundle baseline

The completed performance audit measured `main` at
[`f6ccf1978db27ac03044e8459eb4e605295bb205`](https://github.com/bastiegag/dwmc-client-legacy/commit/f6ccf1978db27ac03044e8459eb4e605295bb205). PERF-01 had been resolved at that
point. The earlier baseline comes from the preceding audit and its exact
historical build inputs could not be independently reproduced.

| Metric                            |           Earlier audit baseline |                  Completed post-PERF-01 measurement |
| --------------------------------- | -------------------------------: | --------------------------------------------------: |
| Total JavaScript                  |                  1,900.0 KiB raw | 1,870.5 KiB raw / 563.4 KiB gzip / 482.6 KiB Brotli |
| Initial static JavaScript closure | 1,105.6 KiB raw / 338.7 KiB gzip | 1,088.0 KiB raw / 326.7 KiB gzip / 277.0 KiB Brotli |
| Initial JS assets                 |         27 module-preload chunks |                      9 assets in the static closure |
| CSS                               |                     87.2 KiB raw |      87.2 KiB raw / 14.2 KiB gzip / 11.7 KiB Brotli |

The current profile listed 58 JavaScript assets. The largest shared vendor
chunk was 732.2 KiB raw (228.2 KiB gzip), loaded by Dashboard. The next largest
shared assets were 346.5 KiB raw / 102.6 KiB gzip and 212.6 KiB raw / 68.3
KiB gzip. Recharts, Base UI React, and React DOM were among the largest
dependency contributions.

The Vite chunk-size warning threshold is 500 KiB. The shared vendor chunk
exceeds that warning threshold, but the audit measured successful route
rendering and found no project-specific performance budget that made the
warning a release blocker. This is informational PERF-02, not a reason to
change chunking by itself.

Route-specific additional static JavaScript closures from the same profile:

| Route                 | Additional gzip estimate |
| --------------------- | -----------------------: |
| Dashboard             |                184.2 KiB |
| Transactions Overview |                179.0 KiB |
| Budgets Plan          |                163.1 KiB |
| Transactions History  |                 59.5 KiB |
| Accounts              |                 58.9 KiB |
| Login                 |                 46.9 KiB |

The remaining route entries were lazy in the Vite manifest. Storybook,
Playwright, and MSW were development tooling and were not observed in the
production route requests.

## Route measurements

The following are medians from three cold/warm runs per route using Chromium
`159.0.8154.6` and Playwright `1.65.2`. The app was served from Vite Preview
with local mocked Auth/API responses and synthetic accounts, transactions,
daily chart points, and budgets. Third-party font requests were blocked.
These are laboratory results, not field Core Web Vitals or real-backend
latency. Cold runs used fresh browser contexts; warm runs reloaded in the same
context.

Desktop: 1280×800, no CPU/network throttling. JS is the cold encoded response
body size in KiB. Requests are cold browser resource requests / `/api/v1`
calls.

| Route                 | Cold FCP / LCP | Warm FCP / LCP | Cold CLS |   Cold JS | Requests / API |
| --------------------- | -------------: | -------------: | -------: | --------: | -------------: |
| Login                 |   392 / 392 ms |    48 / 364 ms |   0.0000 | 374.2 KiB |         17 / 0 |
| Dashboard             |   408 / 452 ms |   360 / 376 ms |   0.0593 | 512.9 KiB |         43 / 7 |
| Transactions History  |   400 / 400 ms |   368 / 368 ms |   0.0000 | 387.9 KiB |         36 / 3 |
| Transactions Overview |   424 / 424 ms |   368 / 388 ms |   0.0000 | 507.6 KiB |         38 / 3 |
| Budgets Plan          |   400 / 400 ms |   360 / 360 ms |   0.0000 | 491.6 KiB |         32 / 3 |
| Accounts              |   400 / 400 ms |   360 / 372 ms |   0.0000 | 387.3 KiB |         31 / 1 |

Mobile: Playwright Pixel 5 profile, 393×851, 4× CPU slowdown, 150 ms latency,
200 KiB/s download, 75 KiB/s upload. The long-task blocking values are a
custom proxy, not Lighthouse Total Blocking Time (TBT).

| Route                 |   Cold FCP / LCP |   Warm FCP / LCP | Cold CLS |   Cold JS | Long-task blocking proxy |
| --------------------- | ---------------: | ---------------: | -------: | --------: | -----------------------: |
| Login                 | 2,196 / 2,656 ms |     572 / 888 ms |   0.0000 | 374.2 KiB |                     0 ms |
| Dashboard             | 3,584 / 3,584 ms | 1,312 / 1,312 ms |   0.0537 | 512.9 KiB |                    36 ms |
| Transactions History  | 3,220 / 3,484 ms | 1,424 / 1,664 ms |   0.0001 | 387.9 KiB |                     0 ms |
| Transactions Overview | 3,736 / 3,996 ms | 1,444 / 1,684 ms |   0.0001 | 507.6 KiB |                    38 ms |
| Budgets Plan          | 3,520 / 3,520 ms | 1,284 / 1,284 ms |   0.0000 | 491.6 KiB |                     8 ms |
| Accounts              | 2,920 / 3,092 ms | 1,104 / 1,284 ms |   0.0000 | 387.3 KiB |                     0 ms |

The mobile long-task blocking figures are a proxy: they sum blocking portions
of observed tasks after FCP during the settling window. They are not Lighthouse
TBT. Warm JS response bodies were served from cache; observed transfer was
4.1–9.7 KiB, primarily request/response overhead and revalidation under Vite
Preview. INP was not measured. No field Core Web Vitals, CDN results, or
production-cache measurements are available.

Cold main-thread CDP task/script durations were:

| Route                 | Desktop task / script | Mobile task / script |
| --------------------- | --------------------: | -------------------: |
| Login                 |               74 / 32 |            198 / 105 |
| Dashboard             |             253 / 148 |            697 / 481 |
| Transactions History  |               94 / 55 |            312 / 192 |
| Transactions Overview |             194 / 109 |            479 / 321 |
| Budgets Plan          |              105 / 65 |            360 / 238 |
| Accounts              |               89 / 46 |            266 / 160 |

## Requests, rendering, and scale

The Dashboard's seven cold API calls were one monthly summary, one accounts
request, one budgets request, and four monthly transaction-overview requests
(current month plus three preceding months). It did not request Transaction
History. Dashboard trend/calendar data, account and budget sections, and
recent transactions have independent loading/error states. The current-month
Overview query is shared between the trend/calendar consumers; selector data
is deferred until the transaction dialog needs it or category color metadata
is missing. This is the current implementation and supersedes older
architecture-audit text that described the Dashboard as not using Overview
data.

Synthetic scale checks found:

- **10,000 transactions:** History requested 25 rows at a time and exposed
  pagination for 400 pages; virtualization was not justified by this result.
- **200 budgets:** Plan rendered all 200 categories in approximately 870 ms
  desktop and 1,004 ms mobile with 4× CPU slowdown. This isolated UI stress
  check used intercepted API calls; it is not an end-to-end network result.
- The normal route baseline used 30 daily chart points.

Representative global listeners, subscriptions, timers, and drawer pointer
listeners have cleanup paths. No confirmed leak was found; heap-growth and
detached-DOM profiling were not performed.

## Findings and follow-up

- **P2 — Constrained-mobile cold loading:** **Confidence: High; release
  blocker: No.** Dashboard and Transactions
  Overview cold LCP were 3.58 s and 4.00 s under the tested mobile
  throttling. Warm LCP was 1.31 s and 1.68 s. This is a measured first-load
  cost in a constrained lab scenario, not a beta usability blocker.
- **Informational — Shared vendor chunk:** **Confidence: High; release
  blocker: No.** The 732.2 KiB raw/228.2 KiB gzip
  chunk alone does not demonstrate a user-visible blocker; routes rendered.
- **Informational — External font dependency:** **Confidence: High that the
  request exists; impact unverified.** `src/styles/globals.css` imports
  Montserrat from Google Fonts. Requests were blocked for the measurements, so
  their effect on LCP, font swapping, and CLS is unquantified.

Post-beta opportunities are targeted shared/chart dependency loading,
constrained-mobile cold-load improvement, measuring external font delivery,
production field Core Web Vitals, and real-backend response/latency
measurements. Do not treat the Vite warning as a release blocker or introduce
memoization/chunk changes without measurable evidence.

## Beta readiness conclusion

**PASS — Performance does not present a confirmed beta release blocker.**
Production-preview smoke coverage passed on desktop and mobile, and all six
representative routes rendered in the laboratory runs. The measured P2 is a
constrained-mobile cold-load follow-up, not a usability failure. This
performance conclusion does not verify production hosting, security controls,
or real-backend latency; see [Deployment](deployment.md) and [Security](security.md).

## PERF-01 resolution

The production artifact previously threw `TypeError: n is not a function`
before the Login page rendered. Removing Rolldown's `maxSize` subdivision
resolved the failure while preserving vendor grouping and lazy routes. The
root-cause regression is guarded by `playwright.production.config.ts` and
`e2e/production-smoke.spec.ts`, which run against a prebuilt `dist/` served
by Vite Preview—not the development server. The completed audit recorded
8/8 production smoke tests passing on desktop and mobile.

Validation at the audited revision:

| Check                              | Result                                     |
| ---------------------------------- | ------------------------------------------ |
| `npm run validate`                 | Exit 0; 308 test files, 1,747 tests passed |
| `npm run test:e2e`                 | Exit 0; 108 passed                         |
| `npm run test:e2e:production`      | Exit 0; 8 passed                           |
| `npm run test:e2e:signup-disabled` | Exit 0; 3 passed                           |
| `npm run profile:build`            | Exit 0                                     |
| `git diff --check`                 | Exit 0                                     |

An earlier validation attempt had a transient loading-state unit-test failure;
the affected test passed in isolation and the final full validation passed.
One production-smoke attempt initially found its preview port occupied; after
the server was stopped, the final run passed 8/8.

## Measurement limitations and isolation

The results use local mocks, not the backend or real financial data. Browser
lab metrics are not production field Core Web Vitals. The earlier bundle
measurements were not rebuilt under a fully reproducible historical
environment, mobile request counts and response sizes were unavailable, and
INP was not measured. Font requests were blocked; memory-growth testing was
not run.

The prior audit disclosed one isolation deviation: an earlier synthetic login
probe reached the repository-configured external Supabase Auth URL after a
profile build ran without local environment overrides. The endpoint could not
be verified as production. The browser did not reach the Dashboard; all
reported route measurements subsequently used explicit local mocks and
blocked fonts. No real user or financial data was used. Always set deterministic,
non-secret Vite values before building or testing; see [Testing](testing.md).
