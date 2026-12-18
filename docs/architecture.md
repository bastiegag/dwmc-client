# Frontend Architecture

## Responsibility and boundaries

`dwmc-client` owns the browser experience: routing, layouts, forms, presentation,
accessibility, Supabase Auth integration, and coordination of backend server
state. It does not authorize users, persist domain data, or replace backend
financial calculations.

```text
Browser -> dwmc-client -> dwmc-api -> Prisma -> local PostgreSQL
                   \-> Supabase Auth -> access token -> dwmc-api
```

The backend remains authoritative for ownership, validation, persistence,
balances, budgets, and summaries. Frontend route protection improves user
experience but is not authorization. See the backend
[API contract](https://github.com/bastiegag/dwmc-api/blob/main/docs/api.md)
and [security model](https://github.com/bastiegag/dwmc-api/blob/main/docs/security.md)
for server implementation details.

## Application flow

```text
page
→ feature hook
→ feature API module
→ src/lib/api-client.ts
→ dwmc-api
```

Supabase Auth provides the browser session. The shared API client reads the
session and sends the access token to the backend; feature code must not attach
headers manually or call `fetch` for domain requests.

## Source layout

| Path                       | Responsibility                                                                                                      |
| -------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| `src/app/`                 | Bootstrap, router, layouts, providers, and app-level pages.                                                         |
| `src/components/ui/`       | Shared shadcn-style primitives.                                                                                     |
| `src/components/form/`     | Reusable form fields and validation presentation.                                                                   |
| `src/components/layout/`   | Application shell, navigation, and layout elements.                                                                 |
| `src/components/feedback/` | Loading, error, and query-state components.                                                                         |
| `src/features/`            | Domain vertical slices such as auth, dashboard, accounts, transactions, budgets, categories, profile, and settings. |
| `src/lib/`                 | API client, Supabase client, QueryClient, formatting, and low-level helpers.                                        |
| `src/shared/`              | Cross-feature systems such as month navigation, date helpers, theme, errors, and contextual actions.                |
| `src/styles/`              | Global CSS, Tailwind theme tokens, typography, radius, and utilities.                                               |
| `src/stories/`             | Foundation and pattern Storybook stories.                                                                           |
| `src/test/`                | Shared Vitest setup, fixtures, MSW handlers, render helpers, and test utilities.                                    |

`src/components/ui/layout/` contains shared layout primitives; the separate
`src/components/layout/` directory contains the application shell and
navigation.

Feature folders commonly contain `api/`, `components/`, `hooks/`, `pages/`,
`schemas/`, `types/`, and a public `index.ts`. The exact folders vary by
feature; follow the existing slice rather than creating empty layers. Imports
between features should use a public root or scoped `index.ts` entry point,
such as `@/features/budgets/hooks` or `@/features/accounts/types`. Keep
same-feature implementation imports local instead of routing them through the
feature's root barrel.

## Providers and routing

`src/main.tsx` validates frontend environment configuration, then mounts the
error boundary, application providers, and router. Providers currently include
TanStack Query, the theme provider, Supabase auth-session synchronization, and
the toast renderer. Routes are lazy-loaded and render through auth or
application layouts. Forms use React Hook Form and Zod schemas; the shared
API client and query hooks own backend communication and server state. Global
CSS defines Tailwind theme tokens, typography, and reduced-motion behavior.
There is no app-wide translation provider. Date and number formatting uses
`Intl`/date-fns and component locale props; current defaults vary between
`en-CA` and `fr-CA`, so locale-sensitive behavior should be explicit when
consistency matters.

The root route redirects to `/login`. Protected application routes include:

- `/dashboard`
- `/transactions`
- `/transactions/list`
- `/budgets` (Plan)
- `/budgets/remaining` (Remaining)
- `/accounts`
- `/categories`
- `/tools`
- `/tools/profile`
- `/tools/settings`

Anonymous auth routes are `/login` and `/forgot-password`; `/signup` is
available only when the centralized `featureFlags.signup` setting is enabled.
When disabled, anonymous `/signup` navigation is replaced with `/login`, while
authenticated users retain the existing redirect to `/dashboard`. This
build-time frontend flag is a UX control only; Supabase must independently
disable public registration for a private beta.
`/reset-password` remains available for an authenticated recovery session.
`/tools/categories` redirects to `/categories`; unmatched routes render the
not-found page.

## State ownership

| State                                                 | Owner                                                              |
| ----------------------------------------------------- | ------------------------------------------------------------------ |
| Supabase session                                      | Supabase Auth, synchronized into TanStack Query.                   |
| Accounts, categories, sections, transactions, budgets | Backend plus TanStack Query.                                       |
| Monthly summary                                       | Backend plus TanStack Query.                                       |
| Dashboard month                                       | Shared current local calendar month; no Dashboard period selector. |
| Transactions month and filters                        | Transactions URL query parameters; dialog edits temporary drafts.  |
| Selected month                                        | URL query parameter `month=YYYY-MM` on Budgets and Transactions.   |
| Form inputs and validation                            | React Hook Form plus Zod.                                          |
| Dialog visibility and temporary UI state              | Local component state.                                             |
| Contextual primary action                             | Shared primary-action context registered by the active page.       |
| Theme preference                                      | Existing ThemeProvider and its storage key.                        |
| Last transaction date per month                       | Local-storage UX helper.                                           |

TanStack Query keys include every response-changing filter, including `month`
and the dashboard summary's `recentLimit`. Transactions History and Overview
use distinct query-key families; Overview keys include the selected month and
normalized applied filters without pagination. Mutations invalidate affected
query families rather than manually refetching. Cross-feature invalidation is
intentional when a transaction affects accounts, budgets, or dashboard data.
Account create, update, and delete mutations invalidate account queries.
Account updates also invalidate transaction and Dashboard queries because
account names, colors, icons, and system metadata are included in those
responses.
Transaction create, update, and delete mutations invalidate account queries
because the backend updates stored balances with each transaction change.
Delete mutations also invalidate dependent transaction, budget, and dashboard
queries when the backend reassigns or removes related records. Deleted entity
detail queries are removed from the cache.
Transaction mutations invalidate monthly Overview queries. Category updates
invalidate them when category names/icons change, and section updates
invalidate them when section names/colors change because Overview returns
current category and section metadata. Category and section deletions already
invalidate the transaction query family.

The API client unwraps the backend's successful response envelope and maps
backend/network failures to a shared `ApiError`; it does not perform runtime
schema validation of successful response bodies. Backend request and response
contracts remain authoritative. See [API integration](api.md).

## Dashboard financial home

The Dashboard presents the current financial situation rather than duplicating
the full Transactions History listing. It loads the current-month monthly
summary (including at most five recent transactions), current accounts,
current-month budgets, and monthly transaction Overview aggregates for the
current month plus three preceding months. The summary, accounts, budgets, and
four Overview requests are independent and can run in parallel; the initial
current-month Overview request is shared by the Dashboard's trend and calendar
consumers through its query key. It does not request the paginated History
list. Budget sections are not fetched for the Dashboard aggregate.

The primary balance is the integer-cent sum of stored account balances, including
system, zero-balance, negative-balance, and savings-goal accounts. Monthly income,
expenses, and net cash flow come from the monthly summary response; net cash flow
excludes transfers. Budget totals use the shared integer-cent budget summary and
usage calculation. Savings goal percentages use the Accounts feature calculation,
with only their visual progress indicators clamped.

Each Dashboard section keeps its own loading, empty, retry, and stale-data
state. The account and budget sections use the same TanStack Query keys as
Accounts and Budgets, so cached results are reused across routes. Transaction
options observe the Dashboard account query rather than issuing another
account request. Category/section options are deferred until the transaction
dialog opens, with a sections-query fallback if recent transaction color
metadata is missing. Existing transaction, account, budget, category, and
section mutation invalidations keep dependent Dashboard data synchronized.

## Month and navigation rules

Budgets and Transactions store their selected month in the URL as
`month=YYYY-MM`; missing or invalid values fall back to the current local
calendar month. Transactions keeps month navigation separate from filter
submission. The Filters dialog edits filter drafts only; applying or resetting
filters never changes the month. Month arrows preserve active filters.

Budgets uses a shared nested layout for Plan and Remaining. The layout owns
the month-scoped budget and budget-section queries, shared loading/error
behavior, page heading, and month navigator. `AppLayout` renders Plan/Remaining
section navigation directly below `AppTopBar`; `BudgetsLayout` renders the
feature-owned navigator inside the shared main content area. Plan owns budget
and section mutations, forms, and category-selection data; Remaining is
read-only and owns only its informational category-details dialog. Navigating
between these routes preserves the URL-selected month and cached query data.
Applying filters or navigating a month updates the URL as one history entry
and resets pagination.

Transactions uses a shared layout at `/transactions`: the index route is
Overview, and `/transactions/list` is History. The layout owns the shared
month navigator and filter controls, result count, create/edit dialog, and
primary action; History owns the existing transaction listing and pagination.
`AppLayout` renders Overview/History section navigation below `AppTopBar` and
provides the same main-content spacing used by Budgets. The layouts preserve
the month, filters, and unrelated query parameters while removing History's
page parameter when switching views.

The Dashboard always requests the current local calendar month. Its
`useCurrentMonth` hook updates at the next month boundary and refreshes on
window focus or document visibility restoration. Dashboard URLs discard only
an obsolete `month` parameter using replacement history; unrelated query
parameters remain intact.

`src/shared/month` contains month validation, formatting, date-range and
navigation utilities, plus the controlled `MonthNavigator`. Transactions
supplies its selected-month label, result count, and callbacks; the app layout
uses the same navigator for Budgets. The shared component does not own URL
state or fetch data.

Mobile global navigation exposes Home, Transactions, Budgets, and Accounts.
The top-bar hamburger menu exposes Categories, Profile, Settings, and Logout
on mobile and desktop; `/tools` redirects to `/tools/settings`. Desktop
navigation exposes Dashboard, Transactions, Budgets, and Accounts. The
Transactions item is active for both its Overview and History routes. The
contextual floating action is registered by the active page and rendered by
the layout.

## Feature boundaries

- Keep backend calls in feature `.api.ts` modules.
- Keep server state in feature query and mutation hooks.
- Keep schemas outside React components.
- Keep feature-specific logic inside its feature.
- Put genuinely cross-feature behavior in `src/shared/`.
- Keep reusable UI primitives outside feature folders.
- Keep backend-derived financial values authoritative in API responses.
- Use public root or scoped feature entry points for application-to-feature and
  cross-feature imports; do not import another feature's private implementation.
- Keep route-level lazy imports in `src/app/router/router.tsx` so each route
  remains a separate loading boundary.
- Keep feature root barrels focused on actual consumers and prefer explicit
  exports over wildcard exports. Do not expose private components just to
  shorten local imports.

Import grouping, type-only imports, and barrel sorting are enforced by ESLint.
The order is React/React-related packages, other external packages, `@/app`,
`@/components`, `@/features`, shared aliases (`@/lib`, `@/shared`, `@/test`,
and `@/stories`), then relative imports. Keep side-effect import execution
order intact. Run `npm run check:dependencies` to check TypeScript path alias
resolution, dependency cycles, and application/feature boundaries.

For frontend conventions, testing, API integration, routing details, and design
system rules, see [development](development.md), [testing](testing.md),
[API integration](api.md), [routing](frontend-routing.md), and
[design system](design-system.md). The [security](security.md),
[accessibility](accessibility.md), [performance](performance.md),
[Storybook](storybook.md), and [deployment](deployment.md) guides cover those
cross-cutting concerns.
