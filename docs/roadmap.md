# Frontend Roadmap

## Purpose

This file tracks planned frontend work.
It should stay honest about what is already implemented and what is still only a placeholder or future improvement.

## Current Focus

The current codebase shows a focus on:

- month-based budgeting and transaction entry
- improving the dashboard summary experience
- keeping the shared navigation and primary action behavior consistent
- expanding tests and Storybook coverage around core flows

## Planned Improvements

- Improve the Tools area beyond the current placeholder entries.
- Expand dashboard visualizations and summary depth.
- Improve responsive behavior on wider screens.
- Add more Storybook coverage for common states.
- Expand accessibility polish around dialogs, navigation, and empty states.
- Add richer reports or charts if they become part of the product direction.
- Add recurring transaction UX if that feature is introduced.
- Add CSV import UX if that feature is introduced.

## Implemented

- Supabase authentication flows and protected routing.
- Dashboard monthly summary.
- Sections and categories.
- Accounts with backend-stored balances that are updated by transaction
  changes and editable through the account API.
- Transactions for income, expense, and transfer types.
- Monthly category budgets.
- Section-grouped monthly budget planning with a Remaining view for category usage, spending, and balances left within budgets.
- URL-based month navigation.
- Responsive desktop/mobile navigation.
- Contextual primary actions.
- Shared API client and TanStack Query integration.
- Profile editing from the Tools area.
- Settings appearance controls from the Tools area (device-local theme preference).
- Vitest, Testing Library, MSW, Playwright, and Storybook coverage infrastructure.

## Placeholder or In Progress

- The Tools area has real Categories, Profile, and Settings destinations.
- The Dashboard already includes monthly summaries, cash-flow views, and
  recent activity; additional analytics and responsive, accessibility, and
  component-coverage improvements may continue to evolve with the product.

## Planned or Unconfirmed

- Production deployment and hosted PostgreSQL are future phases, not part of V1.
- Income budgets, fixed/variable expense classification, optional budget end dates, and carrying prior monthly results forward require an expanded backend budget contract. They are not available in the current API and must not be presented as working frontend controls or financial results.

The following are not implemented and should not be treated as commitments until product scope is confirmed:

- Additional Settings preferences beyond the initial theme control.
- Reports or richer analytics.
- Recurring transactions.
- Import/export workflows.
- Error monitoring and deployment-specific integrations.

Update this document when a planned item becomes an accepted implementation target or ships. Do not list speculative ideas as current features.
