# Copilot Instructions for `dwmc-client`

## Project boundaries

`dwmc-client` is the React/Vite frontend for Dude, Where's My Cash?. It owns
browser routing, presentation, forms, accessibility, and coordination of API
state. The [backend repository](https://github.com/bastiegag/dwmc-api) owns
persistence, authorization, validation, financial calculations, and the API
contract. Treat both repositories as one product when a change crosses that
boundary.

## Source of truth

Consult the canonical guide for the area before making design decisions:

- [Development and conventions](../docs/development.md)
- [Architecture and state ownership](../docs/architecture.md)
- [Routing and navigation](../docs/frontend-routing.md)
- [API integration](../docs/api.md)
- [Design system](../docs/design-system.md)
- [Security](../docs/security.md) and [accessibility](../docs/accessibility.md)
- [Testing](../docs/testing.md), [performance](../docs/performance.md), and
  [Storybook](../docs/storybook.md)
- [Deployment and release status](../docs/deployment.md) and
  [roadmap](../docs/roadmap.md)
- [Product-wide developer playbook](../docs/dev-playbook.md)

Keep the README concise and link to these guides. Update the relevant
documentation when implementation changes affect public behavior, architecture,
environment variables, testing, security, accessibility, performance, or
release workflows.

## Engineering invariants

- Inspect the nearest existing feature, tests, and docs; follow local patterns
  and keep changes surgical.
- Keep feature code in `src/features/<feature>`; keep genuine cross-feature
  behavior in `src/shared`. Cross-feature consumers use a feature's public
  entry point, not its private implementation.
- Keep backend calls in feature API modules, server state in TanStack Query
  hooks, form schemas in Zod schema modules, and form state in React Hook Form.
- Use the shared `apiClient` for backend requests. Do not call `fetch` from
  feature code, attach bearer tokens manually, or use Supabase tables for
  application data.
- Backend authorization and financial values remain authoritative. Frontend
  route guards and feature flags are UX controls, not security boundaries.
- Include all response-changing filters in query keys. Use existing key
  factories and invalidate every affected query family before a mutation
  resolves; do not replace invalidation with manual refetches.
- Budgets and Transactions use URL-backed `month=YYYY-MM`; Dashboard uses the
  current local calendar month. Preserve only relevant state during
  navigation. Consult the routing guide rather than duplicating its rules.
- Preserve route-level lazy loading and existing query/data ownership unless
  evidence justifies a change.
- Treat every `VITE_*` value as browser-visible. Never place backend
  credentials, a Supabase service-role key, or private deployment secrets in
  the frontend.
- Use existing shared form, dialog, drawer, select, and finance registries.
  Keep accessible names, label/error associations, keyboard focus, reduced
  motion, and non-color state cues.
- Add focused behavioral tests for new behavior and regressions. Use
  deterministic fixtures and MSW/Playwright mocks; never require a live
  production service or real financial data.
- Do not add dependencies, change deployment infrastructure, or perform
  unrelated refactoring without explicit need.

## Validation

Use the smallest relevant existing check while iterating. Before considering a
change complete, run the applicable formatting, lint, dependency, type, unit,
build, Storybook, and browser checks documented in
[Testing](../docs/testing.md). For deterministic builds and production-preview
smoke tests, follow the safe non-secret environment setup in
[Development](../docs/development.md).
