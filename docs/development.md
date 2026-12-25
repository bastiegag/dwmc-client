# Frontend Development

## Local workflow

1. Copy `.env.example` to `.env.local`.
2. Configure `VITE_APP_URL`, `VITE_API_URL`, `VITE_SUPABASE_URL`,
   `VITE_SUPABASE_ANON_KEY`, and `VITE_FEATURE_SIGNUP`.
3. Start the local `dwmc-api` service when using the application against
   backend data.
4. Run `npm run dev`.
5. Run focused tests while developing, then `npm run validate` before opening a
   pull request.

## Branch and pull request workflow

- `staging` is the default GitHub branch, integration branch, and configured
  Vercel staging deployment environment. Automatic deployment verification is
  still outstanding.
- `main` is the stable production branch; do not use it as the integration
  branch.
- Create short-lived `feat/*`, `fix/*`, `docs/*`, and `ci/*` branches from
  `staging`. Open development pull requests against `staging` and use **Squash
  and merge**.
- Open release pull requests from `staging` to `main` after release validation.
  Use **Create a merge commit** to preserve the release boundary.
- Keep `staging` and `main` permanent. Do not delete or routinely recreate
  either branch.
- For an urgent production hotfix, branch from `main` and use a reviewed pull
  request into `main`. Promptly open a separate pull request to synchronize the
  same fix back into `staging`; run the applicable CI checks there and resolve
  any divergence before the next release.

CI validates pull requests and pushes on both permanent branches. A separate
workflow can deploy validated Vercel staging builds after successful push CI
when the repository activation variable is `true`; the maintainer confirms it
is set, and issue #14 records one successful automatic run for the exact
staging SHA `fab3b2d33253bd0050b09af8a1109bf046988689`. That result is not
evidence for a different revision. The workflow does not run for pull requests
and supports manual production dispatch, which remains independent of the
read-only release preview. See [Development and Releases](RELEASING.md) for the
quality gate and [Deployment](deployment.md) for current hosting status,
release validation, safe cutover, and rollback guidance.

### HTTP development and physical mobile testing

`npm run dev` serves HTTP at `http://localhost:5182` without requiring
certificates. The Vite proxy forwards `/api/v1` to `dwmc-api` on port `3000`.

Use `npm run dev:mobile` only when testing on a physical device. It serves
HTTPS on port `5182`, bound to `0.0.0.0`, and requires the ignored local files
`.cert/key.pem` and `.cert/cert.pem`. Create a certificate with a trusted local
certificate tool such as `mkcert`; include the computer's LAN IP in its SANs
and install/trust the local CA on the mobile device. Keep the private key local
and never commit certificates.

Open `https://<computer-LAN-IP>:5182` on the device. For Supabase signup
redirects, set `VITE_APP_URL` to that HTTPS origin for the mobile run and allow
the URL in the Supabase Auth redirect settings. `VITE_API_URL` and the API
proxy remain unchanged. Stop the mobile server before starting normal
development; both modes use port `5182`. Playwright starts its own Vite
servers on ports `5183` and `5184`, which must be available.

Supabase is used for Auth only. All `VITE_*` values are browser-visible;
database credentials, service-role keys, and deployment secrets never belong in
this repository.

### Environment variables

| Variable                 | Required | Local purpose                                                           | Safe example                  |
| ------------------------ | -------- | ----------------------------------------------------------------------- | ----------------------------- |
| `VITE_APP_URL`           | Yes      | Frontend origin used in Supabase Auth redirects.                        | `http://localhost:5182`       |
| `VITE_API_URL`           | Yes      | Backend API base path or trusted origin.                                | `/api/v1`                     |
| `VITE_SUPABASE_URL`      | Yes      | Supabase browser Auth endpoint.                                         | `https://example.supabase.co` |
| `VITE_SUPABASE_ANON_KEY` | Yes      | Public Supabase anon/publishable key.                                   | `test-anon-key`               |
| `VITE_FEATURE_SIGNUP`    | No       | Enables public signup UI only when exactly `true`; defaults to `false`. | `false`                       |

These are Vite build-time variables, not runtime secrets. The Supabase anon
key is public client configuration. Never use a service-role key, database
URL, or private credential. The frontend flag does not disable registration
in the Supabase project; see [Security](security.md) and
[Deployment](deployment.md) for private-beta requirements.

`VITE_FEATURE_SIGNUP` defaults to `false`; set it to the exact string `true` in
`.env.local` when exercising public registration locally. Missing or invalid
values keep registration disabled. Vite resolves this flag at build time:
restart the development server after changing it, and rebuild/redeploy to
change it in a deployed bundle.

### Isolated production-preview tests

Playwright uses deterministic Auth and API mocks. The production-preview
suite reads an already-built `dist/` directory, so build it with explicit
non-secret values before running the suite. This avoids embedding any
developer-specific `.env.local` configuration:

```bash
VITE_APP_URL=http://localhost:5185 \
VITE_API_URL=/api/v1 \
VITE_SUPABASE_URL=https://example.supabase.co \
VITE_SUPABASE_ANON_KEY=test-anon-key \
VITE_FEATURE_SIGNUP=false \
npm run build

npm run test:e2e:production
```

`npm run test:e2e` and `npm run test:e2e:signup-disabled` start isolated Vite
development servers and do not require a live API, database, or Supabase
project. `npm run profile:build` also creates a production build; pass the
same explicit values when profiling or comparing bundle sizes so configured
dependencies are not tree-shaken differently. See [Testing](testing.md) and
[Performance](performance.md).

### Full validation

The Storybook browser tests exercise Signup stories. For `npm run validate`,
use non-secret values and set Signup to `true` so the application build uses
the enabled-feature configuration. The Storybook test project stubs Signup
enabled independently of the shell environment, and Storybook auth requests
use a loopback-only test origin with MSW handlers; these stories do not contact
a live Supabase project.

```bash
VITE_APP_URL=http://localhost:5182 \
VITE_API_URL=/api/v1 \
VITE_SUPABASE_URL=https://example.supabase.co \
VITE_SUPABASE_ANON_KEY=test-anon-key \
VITE_FEATURE_SIGNUP=true \
npm run validate
```

`npm run validate` therefore builds with Signup enabled. To verify the
private-beta production configuration, separately build with
`VITE_FEATURE_SIGNUP=false` using the production-preview command above.

### Password policy

Signup and password-reset forms share the frontend password policy: 8–72
characters, at least one uppercase letter, one lowercase letter, one number,
and one supported ASCII special character. Whitespace does not satisfy the
special-character requirement. Login intentionally validates only that a
password is present so existing users are not prevented from signing in.

The Supabase Auth password policy must remain aligned with this shared schema.
The remote project configuration could not be queried from the local workspace;
the special-character requirement is confirmed by the reported
`weak_password` response, while the existing length and character-class rules
are preserved here. Provider `weak_password` responses are normalized to the
stable `WEAK_PASSWORD` application error code without exposing provider
messages.

## Conventions

- Use PascalCase filenames for application React components.
- Preserve kebab-case filenames for shadcn/ui primitives.
- Use the repository's kebab-case convention for hook filenames.
- Use `.types.ts`, `.schema.ts`, `.api.ts`, and `.context.ts` suffixes for
  types, schemas, API modules, and contexts.
- Keep provider components in PascalCase `.tsx` files.
- Keep React contexts separate from provider components so Fast Refresh can
  identify component exports.
- Keep feature code in `src/features/<feature-name>`.
- Use public root or scoped feature `index.ts` exports across feature
  boundaries. Within a feature, import private implementation modules using
  local relative paths rather than that feature's root barrel.
- Keep cross-feature code in `src/shared`.
- Use the shared Base UI Dialog, AlertDialog, and Drawer primitives for modal
  UI. Provide an accessible title, use controlled `open` and `onOpenChange`
  state where the parent owns the workflow, and preserve explicit Cancel and
  Confirm actions for destructive operations. Drawer is the adaptive,
  mobile-first option; `preventClose` blocks dismissal during protected work.
  The primitives provide modal background isolation, focus trapping, Escape
  handling, and focus restoration. See the [overlay guidance](design-system.md#overlay-selection).

## Imports and module boundaries

Keep imports in this order, with a blank line between meaningful groups:

1. React and React-related runtime packages.
2. Other external packages.
3. `@/app` modules.
4. Shared UI, form, feedback, and layout components from `@/components`.
5. Feature modules from `@/features`.
6. Shared domain modules and utilities (`@/shared`, `@/lib`, `@/test`, and
   `@/stories`).
7. Local relative imports.

For example:

```ts
import { useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'

import { Button, type ButtonProps } from '@/components/ui'
import { budgetQueryKeys } from '@/features/budgets/hooks'
import type { Account } from '@/features/accounts/types'
import { useSelectedMonth } from '@/shared/month'

import { BudgetForm } from './BudgetForm'
```

Use inline `type` specifiers when a module provides both runtime values and
types, and standalone `import type` for type-only dependencies. ESLint sorts
groups and named specifiers, merges duplicate imports, and reports unused
imports; `lint-staged` runs its autofix on changed TypeScript files. Do not
reorder side-effect imports whose execution order matters.

Application modules and cross-feature code must import through a feature's
public root or scoped entry point. For example, `@/features/budgets/hooks` and
`@/features/accounts/types` are focused public boundaries. Avoid imports such
as `@/features/budgets/hooks/use-budget-month-data` from another feature, and
avoid importing a feature's root barrel from inside that same feature.
Feature barrels should use explicit exports and expose only symbols with real
consumers. The router is the intentional exception: it imports page and route
modules directly inside lazy loaders to preserve route-level code splitting.

Run `npm run check:dependencies` to verify TypeScript alias resolution, detect
dependency cycles (including type-only edges), and enforce application and
cross-feature boundaries. `npm run lint:fix` applies the configured import
ordering before commit.

Tests mirror their source filename and are colocated with the source. Shared
fixtures, MSW handlers, setup, and test utilities remain under `src/test/`.
Storybook stories remain beside components, while Playwright workflows remain
under `e2e/`.

## Forms and server state

Use React Hook Form with Zod schemas outside components. Show accessible
validation and API errors. Use TanStack Query hooks for server state, include
response-changing filters in query keys, and invalidate every affected key
before a mutation resolves.

Use the composed field components for routine inputs. For custom single-control
compositions, use `FormField`'s render prop and apply its control props to the
actual interactive element; use `Fieldset`/`FieldLegend` for grouped controls.
See the [design-system form guidance](design-system.md#form-fields-and-currency-input)
for native and custom-control examples and the rules for preserving caller
accessibility attributes.

Use the shared `apiClient` for backend requests. Do not call `fetch` directly
from feature components or use Supabase tables for domain data. Backend-owned
financial calculations and authorization must not be reimplemented in the
frontend.

## Pull requests and quality gates

Keep changes focused and use Conventional Commit messages. Update the canonical
documentation when routes, environment variables, scripts, contracts,
architecture, or workflows change.

Run:

```bash
npm run format:check
npm run lint
npm run check:dependencies
npm run typecheck
npm run test
npm run build
npm run build-storybook
```

The `validate` script runs these checks, including the Storybook build. The CI
workflow runs the quality checks on pushes and pull requests targeting `main`;
Playwright runs separately. Standard unit, Storybook browser, and Playwright
tests use mocks and do not require a live API or database. The product-wide
process and definition of done are maintained in the [shared Developer
Playbook](dev-playbook.md).
