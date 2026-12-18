# Frontend API Integration

The frontend consumes `dwmc-api` through feature API modules and the shared `src/lib/api-client.ts`:

```text
page or hook
→ feature API module
→ apiClient
→ dwmc-api
```

The backend API documentation is the contract authority. See the
[backend API contract](https://github.com/bastiegag/dwmc-api/blob/main/docs/api.md)
and [backend security model](https://github.com/bastiegag/dwmc-api/blob/main/docs/security.md)
for server-side details.

## Client Behavior

`apiClient`:

- Reads `VITE_API_URL` and joins it with the requested path.
- Reads the current Supabase session and sends `Authorization: Bearer <access token>` when available.
- Serializes non-GET bodies as JSON.
- Parses JSON responses when the response content type is JSON.
- Returns the parsed successful response to the caller.
- Converts failed responses into `ApiError` with `status`, optional `code`, and optional `issues`.
- Converts network failures into `ApiError` with code `NETWORK_ERROR` and status `0`.

Feature code should not attach auth headers manually, call Supabase tables, or call `fetch` directly.

## Backend Contract

The backend uses `/api/v1` resource paths. Successful responses generally use:

```json
{ "data": {} }
```

Cursor-paginated section and category lists use:

```json
{ "data": [], "nextCursor": null }
```

Transactions use offset metadata:

```json
{ "data": [], "meta": { "page": 1, "pageSize": 20, "total": 0, "totalPages": 0 } }
```

Accounts expose `id`, `name`, `isSystem`, `currentBalance`, `goal`, `color`,
`icon`, `createdAt`, and `updatedAt`. `isSystem` identifies the automatically
provisioned, protected default account; its name and other editable properties
may be customized. Creation accepts `name`,
`currentBalance`, `goal`, `color`, and `icon`; updates accept those fields
optionally. `currentBalance` can be positive, negative, or zero and is directly
editable through `PATCH /accounts/:id`. Goals are optional positive amounts on
any account. `DELETE /accounts/:id` permanently deletes a zero-balance
non-system account; accounts with a non-zero current balance cannot be deleted.
The default account cannot be deleted. Account deletion sets historical
transaction account relations to `null` rather than deleting those transactions.
The `isSystem` response metadata is also included in transaction and Dashboard
account projections.

DELETE endpoints permanently remove accounts, transactions, categories,
sections, and budgets. Deleting a transaction reverses its effect on account
balances. Deleting a category reassigns its transactions to the protected
default category and removes its budgets. Deleting a section moves its
categories to the protected default section. Protected system categories and
sections can be customized but cannot be deleted; a protected category cannot
be moved to another section.
New income and expense transactions preselect the protected default account
when its account options are available. Editing transactions preserves their
existing account relation, including deleted-account history, and transfers do
not receive an automatic account selection.

Errors use:

```json
{ "error": { "code": "VALIDATION_ERROR", "message": "Validation failed", "issues": {} } }
```

The exact request schemas, filters, status codes, and resource endpoints are
maintained in the
[backend API contract](https://github.com/bastiegag/dwmc-api/blob/main/docs/api.md)
and backend route/schema files.

## Feature Modules and Queries

Feature API modules live under feature `api/` directories for accounts, categories, category sections, budget sections, dashboard summary, transactions, and budgets. TanStack Query hooks wrap those functions for reads and mutations.

Transaction query keys include the selected month, search/type/account/category
filters, and pagination. The frontend requests transactions with
`month=YYYY-MM`; the backend's inclusive `startDate` and `endDate` date-only
query parameters remain available to API clients. The client does not send
`month` alongside date bounds. The dashboard summary request currently includes
`recentLimit: 5` from the page.

The Transactions Overview page uses
`GET /api/v1/transactions/overview?month=YYYY-MM` through its dedicated
`getTransactionOverview` API function and query hook. Its strict request accepts
`month` (required), and optional `type`, `accountId`, `categoryId`, and `search`.
It does not accept pagination or date-bound parameters. The API response is
unwrapped from `{ "data": ... }` and contains backend-calculated monthly totals,
per-type counts, one UTC date-only row for every day, and expense groups with
current category and section metadata. `accountId` matches only
`Transaction.accountId`, including the existing Transaction History semantics;
it does not match transfer source or destination account fields.

Overview query keys include the selected month and normalized applied filters
and are separate from History list keys. Transaction create, edit, and delete
invalidate overview queries. Category name/icon changes and section name/color
changes also invalidate them because the expense groups include current
metadata. See [the backend API contract](https://github.com/bastiegag/dwmc-api/blob/main/docs/api.md#monthly-transaction-overview)
for the response fields, calculations, empty behavior, and error responses.

Section, category, and budget section list clients consume the backend cursor contract internally and fetch all pages for selector-facing data. Budget section queries are scoped to the selected `month=YYYY-MM`. Budget creation and edits send `budgetSectionId`; budget updates do not send a month. Lists include all remaining records. Deletion permanently removes records; there is no restore flow.

Current invalidation behavior is documented in [architecture](architecture.md). Mutation hooks invalidate the known dependent query families, including cross-feature views such as budgets and the dashboard when transactions change.

## Authentication Boundary

Supabase owns browser authentication. The backend validates the access token and scopes domain data to the authenticated user's `UserProfile`. Frontend route protection improves UX but is not authorization; the backend remains authoritative.

The backend auth contract includes bearer-token validation on protected routes
and `GET /api/v1/auth/me` profile synchronization. See the
[backend security model](https://github.com/bastiegag/dwmc-api/blob/main/docs/security.md)
for the canonical security boundary.

The authenticated profile contract is `GET/PATCH /api/v1/profile`. The client sends only editable application fields; identity comes from the bearer token and email remains Supabase Auth data.

On logout or any auth event that removes the session, the frontend removes cached user-sensitive domain queries while preserving the auth-session query so protected-route loading can settle correctly.

When changing an API-dependent feature, inspect the
[backend repository](https://github.com/bastiegag/dwmc-api) before changing
request types, response handling, filters, or mutation behavior.
