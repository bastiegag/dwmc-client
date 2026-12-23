# Storybook

Storybook is the visual and interaction reference for reusable UI and
representative feature components. It is not a separate design-system package
or a production application deployment. The `Vercel Deploy` GitHub Actions
workflow deploys its independent prebuilt output only after the validated
revision gate and environment-specific approvals.

## Commands and build

```bash
npm run storybook
npm run build-storybook
```

The development server uses port `6006`. The static build writes to
`storybook-static/`. `npm run build-storybook:vercel` creates a Vercel Build
Output API deployment in `.vercel/output/`; it is intended for the separate
Storybook Vercel project and does not change the application project's
repository-level `vercel.json`.

Storybook is included in `npm run validate` and the CI quality workflow.
Storybook interaction stories are also discovered by the Vitest Storybook
browser project in `vitest.config.ts`.
`npm run test:vercel-deploy` covers the mocked deployment entry point and
Storybook HTTP/header smoke checks. It does not verify the live Vercel project.

## Organization

Stories are discovered from `src/**/*.stories.*`. The sidebar groups work under
`Design System`:

- **Foundations** — live tokens, typography, spacing, surfaces, and icons.
- **Primitives** — low-level controls and building blocks grouped by actions,
  forms, layout, navigation, overlays, feedback, data display, and disclosure.
- **Form Fields** — composed fields with labels, descriptions, validation, and
  accessibility relationships.
- **Patterns** — repeated multi-component behavior such as form validation,
  loading, errors, and empty states.
- **Product** — deterministic examples from accounts, authentication, budgets,
  categories, dashboard, profile, settings, and transactions.

Colocate component stories as `ComponentName.stories.tsx`. Keep
foundation-only stories under `src/stories/foundations/`. Use explicit,
human-readable CSF titles, typed args, `tags: ['autodocs']` for public
component documentation, and controls for useful public props. Document
composition guidance rather than generating a story for every possible prop
combination.

## Providers, data, themes, and viewports

`.storybook/main.ts` configures the React/Vite framework, a11y, themes, docs,
Vitest, and Chromatic addons, plus the `@` alias. `.storybook/preview.ts`
loads global styles, the MSW loader, light/dark theme decorator, story order,
and viewport presets:

| Preset       |   Viewport |
| ------------ | ---------: |
| Small mobile |  320 × 640 |
| Large mobile |  430 × 932 |
| Tablet       | 768 × 1024 |
| Desktop      | 1280 × 800 |

Storybook defaults to light theme and offers light/dark toolbar selection; it
does not emulate the operating system's `system` theme option.
`.storybook/with-app-providers.ts` supplies a MemoryRouter, QueryClient with
retries disabled, ThemeProvider, and toaster where a story needs app context.

| Change                                              | File                               |
| --------------------------------------------------- | ---------------------------------- |
| Story discovery, addons, framework, alias           | `.storybook/main.ts`               |
| Global styles, theme decorator, ordering, viewports | `.storybook/preview.ts`            |
| App providers for stories                           | `.storybook/with-app-providers.ts` |
| A component or product story                        | Colocated `*.stories.tsx` file     |

Stories must use synthetic deterministic data. API-facing stories should use
story-level MSW handlers at the configured local API origin
`http://localhost:8787`. Auth-related stories use the local Supabase-compatible
test origin `http://localhost:8788` and a dummy public key. Both endpoints are
forced by Storybook/Vitest configuration so application `.env` values cannot
redirect stories to a live API or Supabase project. Unhandled requests can only
reach these local test origins; do not reuse a production `.env.local`
configuration. Storybook Signup is enabled only to exercise both
authentication-link states; it does not enable a real registration service.
The Vitest Storybook project stubs the Signup flag in
`.storybook/vitest.setup.ts`, independently of the shell environment. The
regular unit-test project and production application flag are unchanged.

## Storybook deployment security

The Storybook Vercel output applies these response headers to every served
path:

- `Content-Security-Policy` restricts scripts, network connections, frames,
  images, fonts, workers, and other resource types to this deployment by
  default. `frame-ancestors 'self'` permits only same-origin embedding so the
  Storybook manager can load its preview iframe; `frame-src 'self'` restricts
  the manager to that preview.
- `X-Frame-Options: SAMEORIGIN` is the compatible anti-framing fallback.
- `Referrer-Policy: strict-origin-when-cross-origin` limits cross-origin
  referrer detail.
- `Permissions-Policy: camera=(), geolocation=(), microphone=()` disables
  unused device capabilities.
- `X-Content-Type-Options: nosniff` prevents MIME-type sniffing.

The policy allows `https://fonts.googleapis.com` for the Montserrat stylesheet
imported by the shared application styles, including its stylesheet connection,
and `https://fonts.gstatic.com` for Google Font files; Storybook's bundled
fonts are served from this deployment. `data:` and `blob:` images are limited
to inline SVG icons and Docs file-preview URLs, while `blob:` workers support
Storybook's documentation syntax highlighter. Inline styles are allowed
because Storybook's generated manager/preview HTML and runtime styling require
them. Inline scripts are not broadly allowed:
SHA-256 hashes are generated from the inline scripts in the built HTML and
allow only those exact bootstrap scripts. `connect-src 'self'` deliberately
does not allow the loopback-only API/Auth test origins used in local Storybook
tests.

The CSP is assembled from the built HTML so script hashes stay synchronized
with the Storybook version and output. Do not add broad script, network, or
wildcard source allowances to work around a violation; identify the resource
and narrow the policy only if a deployed story genuinely requires it.

The output uses Vercel's Build Output API so headers are specific to the
Storybook deployment rather than shared through root `vercel.json`. See
[Deployment](deployment.md) for the separate-project settings and deployed
verification steps. The workflow checks the deployed entry point, story index,
representative iframe and script asset, plus response headers. It cannot prove
that stories or Docs are interactive in a browser; that remains a manual
acceptance check. A successful local build or mocked HTTP test does not
establish that the project has been configured or that deployed headers are
active.

## Adding a shared component story

1. Check for an existing primitive, composed field, or pattern before adding
   another component.
2. Put the story beside the component and choose the matching sidebar
   category.
3. Show the default state plus meaningful loading, empty, error, validation,
   disabled, focus, and theme variants supported by the component.
4. Provide accessible labels and deterministic fixtures. Add MSW only when
   the story genuinely exercises a request.
5. Include `play` interactions only when they clarify public behavior; keep
   unit/accessibility tests authoritative for regression coverage.
6. Run `npm run test` and `npm run build-storybook`.

See [Design System](design-system.md) for component ownership, tokens, and
composition rules, and [Testing](testing.md) for Storybook browser testing.

## Storybook readiness review

The reviewed inventory contains 139 colocated `*.stories.tsx` files and 760
named story exports. All metadata titles are unique and grouped under
`Design System`; shared primitives/patterns are separated from Product
examples. Six component stories now expose Autodocs and focused documentation.
The 16 remaining files without Autodocs are the 15 token/pattern reference
pages and the product-level Transactions layout, where generated component
prop documentation would not add useful guidance.

| Shared component area   | Source modules | Colocated stories | Coverage decision                                                                   |
| ----------------------- | -------------: | ----------------: | ----------------------------------------------------------------------------------- |
| `src/components/ui`     |             43 |                43 | All shared UI primitives have stories.                                              |
| `src/components/form`   |             23 |                20 | The three missing standalone stories are reviewed below and covered in composition. |
| `src/components/layout` |             11 |                 5 | The remaining shell utilities do not all need independent component pages.          |

| Candidate           | Decision                                                                                                                                                                                           |
| ------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `FormDrawer`        | Added a dedicated story for controlled open/close, full-screen mobile presentation, and dismissal prevention while saving. Its interaction checks verify dialog content and close/reopen behavior. |
| `FinanceIcon`       | Added a registry gallery, controls for registry icons and semantic colors, and an accessible unknown-icon fallback example.                                                                        |
| `FormDeleteButton`  | No standalone story. It is exercised in edit-form stories for accounts, categories, sections, budgets, and transactions, where its delete action has the relevant form context.                    |
| `SelectionFieldRow` | No standalone story. It is covered through responsive selects and composed color/icon selection fields.                                                                                            |
| `FormError`         | No standalone story. Auth/profile form error stories show it in context, and its focused component tests cover empty and alert behavior.                                                           |

The six layout modules without colocated stories are `AppTopBar`,
`ContextualFloatingActionButton`, `Container`, `Logo`, `SkipLink`, and
`ThemeToggle`. `Container` is a styling wrapper; `Logo` is visible in the
sidebar examples; the theme toolbar and `ThemeToggle` tests cover theme
switching; and the remaining modules are app-shell composition or
accessibility helpers. A complete `AppLayout` story would be a useful
post-beta enhancement, but is not required to publish this component-focused
Storybook.

The mobile bottom navigation and desktop sidebar have Autodocs descriptions;
four Transactions Overview summaries also document their aggregate data and
empty/fallback behavior. `TransactionsLayout` remains documented as a
product-level composition rather than a reusable primitive. Navigation and
dialog stories use the existing responsive presets; the Storybook a11y addon
is available for manual review, while interaction stories assert important
roles, labels, and keyboard/user actions.

### Static build measurements and publication

The 2026-12-16 static build contains 323 JavaScript assets and one CSS asset
under `storybook-static/assets/`; the complete output is 677 files and 14.93
MiB. The CSS is 87.2 KiB. The largest preview assets are Storybook-only:
`runtime` is 792.7 KiB raw (224.6 KiB gzip, 184.5 KiB Brotli), and `axe` is
645.0 KiB raw (182.2 KiB gzip, 150.0 KiB Brotli). Vite continues to warn about
these two assets exceeding its 500 kB threshold; they are not production
application chunks.

An earlier architecture audit recorded 311 JavaScript assets and the same raw
`runtime` and `axe` sizes. The current preview asset directory contains 12
more JavaScript files. The full 14.93 MiB static output also includes Storybook
manager/addon assets, so that total is not directly comparable to the prior
asset count. No chunking configuration or warning threshold was changed.

Validation completed on the static output: `npm run validate` passed with 310
test files and 1,753 tests; the complete Storybook project also passed with
`VITE_FEATURE_SIGNUP=false` (139 files, 760 tests). A separate safe app build
and a `VITE_FEATURE_SIGNUP=false npm run build-storybook` both passed. Chromium
smoke checks rendered the full-screen drawer and finance icon registry at
320 × 640, and the desktop sidebar in dark theme at 1280 × 800. The Signup
enabled/disabled Login stories rendered the expected link states, with no
uncaught page errors. The test blocked non-local requests and stubbed the
shared stylesheet's Google Fonts request; no Auth/API request reached an
external host.

Storybook publication is managed by the separate Vercel project, not a
repository workflow. Its configured API/Auth URLs are loopback-only test
endpoints, and no production environment file or real credentials should be
included when building or publishing it. The hosting project and deployed
header behavior still require manual verification after configuration.
