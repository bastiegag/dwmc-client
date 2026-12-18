# Frontend Routing and Navigation

## Overview

The app uses React Router with a protected application area and a separate auth area.

The protected shell is rendered by the app layout, while auth screens use a dedicated auth layout.

## Main App Routes

The current route map includes:

- `/dashboard`
- `/transactions` (Transactions Overview)
- `/transactions/list` (Transaction History)
- `/budgets` (Budget Plan)
- `/budgets/remaining` (Budget Remaining)
- `/accounts`
- `/tools/profile`
- `/tools/settings`
- `/categories`
- `/login`
- `/signup` (only when `VITE_FEATURE_SIGNUP=true`; otherwise redirects to `/login`)
- `/forgot-password`
- `/reset-password`

The root route redirects to `/login`.
Signup visibility and routing use the centralized build-time
`featureFlags.signup` value. Disabled signup redirects anonymous users to
`/login` with replacement navigation; authenticated users continue to redirect
to `/dashboard`.
The protected app index route redirects to `/dashboard`.
The protected `/tools` index redirects to `/tools/settings`.
The `/tools/categories` path redirects to `/categories`.

## Month and Filter Navigation

Budgets and Transactions store their selected month in the URL as
`month=YYYY-MM`. The Dashboard always uses the current local calendar month and
does not use this URL state.

Rules:

- If `month` is missing or invalid on Budgets or Transactions, the page uses
  the current local month.
- `month=YYYY-MM` is the canonical Transactions URL parameter.
- Legacy multi-period Transactions URLs are normalized with replacement
  history before the page uses them: a weekly URL maps to the month containing
  its `week` date, a yearly URL maps to January of that year, and a custom
  range maps to the month containing its `startDate`. A valid `month` takes
  precedence; malformed legacy URLs fall back to the current month. Legacy
  range parameters are removed, and stale pagination is removed when converting
  a non-month range.
- Transaction filters use `search`, `type`, `accountId`, and `categoryId`.
  Invalid transaction types and overlong searches are ignored.
- The Filters dialog edits transaction filters only. Apply and Reset never
  change the selected month; applying filters resets pagination and writes one
  URL history entry. Cancel and Escape discard drafts. Previous/next month
  actions are available from MonthNavigator and preserve active filters.
- Transaction requests use `month=YYYY-MM`. The backend's inclusive
  `startDate` and `endDate` query parameters remain available to API clients,
  but the frontend no longer selects or requests date ranges.
- Transaction month and filter parameters are not carried to Dashboard or
  Budgets navigation.
- Dashboard ignores a `month` parameter and removes only that parameter from
  its URL with replacement history. Other query parameters are preserved.
- The Dashboard refreshes its current month at local month rollover and when
  the window regains focus or visibility.
- The selected month is not stored in localStorage.
- Budgets and Transactions use URL-selected months; the Dashboard uses the
  current month independently.
- App navigation preserves monthly selection where applicable and does not
  carry transaction-only month or filter parameters to Dashboard or Budgets.

Examples:

- `/dashboard`
- `/transactions?month=2026-06` (Overview)
- `/transactions/list?month=2026-06` (History)
- `/budgets?month=2026-06`
- `/budgets/remaining?month=2026-06`

## Transactions Section

Transactions shares one layout and URL-backed month/filter selection across its
two child views:

- **Overview** at `/transactions` presents backend-calculated monthly totals,
  transaction counts, a daily cash-flow chart/table, and expense groups for
  the selected month and applied filters. It uses the aggregate Overview API
  rather than loading the full History list; see [API integration](api.md).
- **History** at `/transactions/list` owns the existing transaction list,
  pagination, editing, and permanent deletion workflows.
- The secondary Overview/History navigation is available on both views.
  Switching views preserves month, filters, and unrelated query parameters,
  while dropping the History-only `page` parameter.
- The shared Transactions layout owns the MonthNavigator, Filters dialog
  dialog, transaction creation/edit dialog, and primary action. Neither view
  mounts a duplicate dialog or navigator.

## Budgets Sections

Budgets shares one layout and the selected `month=YYYY-MM` across two nested
routes:

- **Plan** at `/budgets` owns budget and section creation, editing, and deletion
  workflows.
- **Remaining** at `/budgets/remaining` is informational and supports
  read-only budget details.
- Shared monthly budget and section queries live in the layout, which also
  provides section navigation and common loading/error states.
- Navigation links preserve the month query parameter. Direct access, refresh,
  and browser history work on both child routes.

## Month Navigator

The shared controlled MonthNavigator is rendered by the Transactions layout
and by the app layout on Budgets. Transactions displays its selected-month
label and matching transaction count, opens the transaction Filters dialog
from the center action, and navigates month by month with the arrows. Budgets
uses the same component.
The Dashboard is current-month-only and has no MonthNavigator.

The component is presentation-only; pages provide labels, counts, URL-backed
state, and callbacks.

## Mobile Navigation

The mobile bottom navigation links to the main app destinations and preserves
the monthly selection for Budgets. It preserves Transactions month/filter
state when navigating between its Overview and History destinations and drops
History pagination.

Current mobile global destinations:

- Home
- Transactions
- Budgets
- Accounts

Categories, Profile, Settings, and Logout are available from the hamburger menu
in the top bar on mobile and desktop.

The Transactions item is active on both `/transactions` and
`/transactions/list`. The Dashboard Home item is active only on `/dashboard`.
The Budgets item is active on both `/budgets` and `/budgets/remaining`.
Transactions and Budgets each have secondary section navigation; Dashboard no
longer has a secondary section navigation.
Example:

If the current URL is `/budgets?month=2026-05`, tapping Accounts navigates to `/accounts?month=2026-05`.

## Desktop Navigation

The desktop sidebar links to Dashboard, Transactions, Budgets, and Accounts.
The hamburger menu in the top bar provides Categories, Profile, Settings, and
Logout. The sidebar preserves the month for Budgets and transaction
period/filter state when already inside Transactions, while dropping History
pagination. The Transactions item is active for both nested views.

## Contextual Floating Action

The shared floating `+` button is registered by the active page and rendered by the app layout.

Current behavior:

- Dashboard: add transaction
- Transactions: add transaction
- Budgets: hidden; section creation is available from the Plan view
- Accounts: add account
- Categories: add section or add category, depending on whether any sections exist
- Profile and Settings: hidden unless a page registers an action

The action is page-driven so the layout can stay generic.

## Hamburger Menu

The top-bar hamburger menu is available at mobile and desktop widths and
contains:

- Categories
- Profile
- Settings
- Logout

Categories links to `/categories`; Profile and Settings link to `/tools/profile`
and `/tools/settings`. Logout uses the existing authentication flow. Selecting
a destination closes the menu and navigates without carrying month, period, or
filter query parameters. `/tools` redirects to `/tools/settings` for existing
bookmarks.

## Route Guidelines

- Use links for navigation.
- Use buttons for actions.
- Preserve month in app navigation where relevant.
- Keep route-level logic in pages or layouts, not low-level components.
- Avoid duplicating navigation config when a shared nav source already exists.

The local Vite server serves the SPA during development. Direct navigation and refreshes of nested routes should be covered by local browser tests.
