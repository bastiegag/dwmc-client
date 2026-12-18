# Accessibility

The application uses semantic HTML, accessible shared controls, keyboard
focus management, and automated axe checks. These practices improve
accessibility but do **not** establish full WCAG conformance.

## Component and interaction practices

- Prefer native buttons, links, headings, lists, tables, and form controls
  when their built-in semantics fit the interaction.
- Give each control an accessible name. Use the composed fields in
  `src/components/form/` or `FormField` so labels, descriptions, required
  state, disabled state, and validation errors are associated with the
  focusable control.
- Use the shared Base UI dialog, alert-dialog, drawer, menu, and selection
  primitives rather than implementing a competing focus or overlay system.
  Dialogs require an accessible title/description, keyboard dismissal,
  trapped focus, and focus restoration.
- Preserve visible `focus-visible` styles, disabled and invalid states, and
  error/status announcements. Do not encode meaning by color alone.
- Respect reduced-motion preferences. The progress-stripe animation is
  disabled when `prefers-reduced-motion: reduce` is active.
- Review light and dark themes, responsive layouts, and touch targets. Shared
  mobile select rows target a minimum 44px touch height.

See [Design System](design-system.md) for field composition, responsive
drawers/selects, theme tokens, and overlay rules.

## Charts and financial information

Charts need meaningful headings, descriptions, units, labels, and a usable
non-visual alternative. The Transactions cash-flow chart exposes an
accessibility-layer chart, a named legend and group, a description, and a
screen-reader-only table containing exact daily values. Treat that as a
pattern, not proof that every chart already provides equivalent data access.
Review each visualization for keyboard and screen-reader use, exact financial
values, and a table or text alternative.

## Automated coverage

The project uses `vitest-axe` for selected component tests, `@axe-core/playwright`
in the browser suite, and Storybook's a11y addon. The Playwright
`e2e/application-accessibility.spec.ts` checks empty and populated application
routes, a populated dark-theme budget view, account creation and validation,
and category deletion confirmation. Authentication form tests also run axe.

Automated axe results cover only the rendered states and rules exercised by
those tests. They do not prove full WCAG 2.2 AA compliance, cover every page
state, validate every contrast combination, or replace assistive-technology
testing.

Run the relevant checks with:

```bash
npm run test
npm run test:e2e
```

`npm run validate` includes the Vitest Storybook browser project. The full
Playwright suite includes the application accessibility spec and uses
deterministic Auth/API mocks; it does not require production services.

## Manual review checklist

When adding or changing a component or workflow, verify:

1. Keyboard-only operation, logical focus order, visible focus, Escape and
   Enter/Space behavior, and focus restoration after dialogs/drawers close.
2. Screen-reader names, labels, descriptions, error/status announcements,
   table headers, and chart alternatives.
3. Browser zoom/reflow, small and large mobile layouts, touch target size, and
   both light and dark themes.
4. Text and control contrast, disabled/invalid states, reduced motion, and
   interactions that do not rely on color or animation alone.
5. Loading, empty, validation-error, API-error, and successful states—not only
   the default story.

Record a manual or comprehensive WCAG review separately; do not describe the
application as compliant based only on automated checks.
