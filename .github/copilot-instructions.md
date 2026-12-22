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

<!-- BEGIN SHARED COPILOT INSTRUCTIONS -->

# Shared Copilot instructions

## Engineering

- Prefer simple, maintainable solutions that follow the repository's existing architecture and conventions.
- Keep changes focused on the request. Avoid unrelated refactoring, unnecessary dependencies, and unnecessary abstractions.
- Inspect existing implementations and reuse established components, utilities, and patterns before adding new ones.
- Preserve backward compatibility unless a breaking change is explicitly required.
- Write clear, consistent code; avoid duplication and handle errors and edge cases appropriately.

## Security and accessibility

- Never expose credentials, secrets, or access tokens. Preserve authentication and authorization boundaries, validate untrusted input, and follow least-privilege principles.
- Do not weaken security controls to make tests pass. Report newly identified security concerns separately when they are outside the requested scope.
- Preserve accessibility requirements in user-facing changes, including semantic markup, keyboard navigation, focus management, and accessible names. Follow repository-specific accessibility standards and validate where appropriate.

## Testing and documentation

- Follow repository-specific validation commands and coding standards. Add or update relevant automated tests and consider regression coverage.
- Run appropriate checks before declaring work complete. Report actual results and explicitly identify skipped, failed, or unavailable checks; never claim an unexecuted test passed.
- Do not weaken tests merely to obtain passing results.
- Update relevant documentation when behavior, architecture, configuration, or public interfaces change. Keep it aligned with implementation and document breaking changes and migrations without unnecessary duplication.

## Git and scope

- Use focused, descriptive commits and follow repository-specific branch and commit conventions.
- Do not overwrite unrelated user changes or commit generated files unless required. Never commit secrets.
- Do not force-push, merge pull requests, or delete branches without authorization.

## GitHub issues

- Follow the shared guidance for [issue types](https://github.com/bastiegag/.github/blob/main/docs/issue-management.md), [issue fields](https://github.com/bastiegag/.github/blob/main/docs/issue-fields.md), and [Issue Forms](https://github.com/bastiegag/.github/blob/main/docs/issue-templates.md).
- Use native issue types **Bug**, **Feature**, and **Task**, and the existing account-level **Priority**, **Area**, and **Effort** fields. Reuse relevant existing labels.
- Create clear, actionable issues with testable acceptance criteria. Do not guess missing requirements or invent metadata; verify the intended Project association.

## Pull requests

- Follow the shared [pull request template and management guide](https://github.com/bastiegag/.github/blob/main/docs/pull-request-management.md).
- Inspect the actual diff, summarize meaningful changes, link relevant issues, report real validation results, and identify remaining limitations.
- Use closing keywords only when the pull request completes the issue. Do not mark incomplete work as complete.

## GitHub Projects

- Follow the shared lifecycle: **Backlog**, **Todo**, **In Progress**, **In Review**, and **Done**. Never treat In Review as completion.
- Respect native issue-status synchronization. Do not modify Project statuses, fields, workflows, or views unless explicitly requested.

## Completion reports

Report implemented changes, relevant validation results, known limitations, remaining work, and changes intentionally excluded from scope. Keep reports concise and evidence-based.
<!-- END SHARED COPILOT INSTRUCTIONS -->
