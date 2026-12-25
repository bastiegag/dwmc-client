# Dude, Where's My Cash?

![Node.js](https://img.shields.io/badge/Node.js-24.x-339933?logo=node.js&logoColor=white)
![React](https://img.shields.io/badge/React-19.3.1-61DAFB?logo=react&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-6.0.3-3178C6?logo=typescript&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-8.4.1-646CFF?logo=vite&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind%20CSS-4.3.5-06B6D4?logo=tailwindcss&logoColor=white)
![Storybook](https://img.shields.io/badge/Storybook-11.0.1-FF4785?logo=storybook&logoColor=white)
![Vitest](https://img.shields.io/badge/Vitest-5.1.2-6E9F18?logo=vitest&logoColor=white)
![Playwright](https://img.shields.io/badge/Playwright-1.65.2-2EAD33?logo=playwright&logoColor=white)

The [dwmc-client repository](https://github.com/bastiegag/dwmc-client) contains
the React/Vite frontend for Dude, Where's My Cash? (DWMC), a local-first
personal budgeting app for monthly cash flow, accounts, transactions, budgets,
and summaries. The companion [backend repository](https://github.com/bastiegag/dwmc-api)
owns persistence, authorization, financial rules, and the API contract.

> **Status:** Private local-first V1 frontend. `staging` is the default
> integration branch; `main` is reserved for stable production releases. The
> maintainer confirmed manual Vercel deployments and PR previews, and issue #14
> records successful automatic app and Storybook deployment for the exact
> staging SHA `fab3b2d33253bd0050b09af8a1109bf046988689`. Do not generalize that
> evidence to another revision or to production. The package remains `0.1.0`;
> no tag or release has been published. See [Development and Releases](docs/RELEASING.md)
> and [Deployment](docs/deployment.md) for current evidence and remaining checks.

## Features

- Review monthly cash flow, recent transactions, accounts, and budgets.
- Organize accounts, sections, and categories.
- Create, edit, filter, and delete income, expense, and transfer transactions.
- Plan monthly category budgets and review remaining amounts.
- Authenticate with Supabase Auth; store application data through the backend.

## Architecture

```text
Browser -> dwmc-client -> dwmc-api -> Prisma -> PostgreSQL
                   \-> Supabase Auth (browser session) -> bearer token -> dwmc-api
```

The frontend owns routing, forms, presentation, accessibility, and coordination
of API state. It does not connect to PostgreSQL, authorize users, or replace
backend financial calculations. The Supabase browser client handles Auth only;
all application-domain requests use the shared authenticated API client.

## Stack

React, TypeScript, Vite, React Router, TanStack Query, React Hook Form, Zod,
Base UI, Tailwind CSS, Supabase Auth, Vitest, Testing Library, MSW, Playwright,
and Storybook. See `package.json` for current versions.

## Local development

Use Node.js 24.x. To run the application against local data, first configure
and start the companion API, its isolated local PostgreSQL database, and a
Supabase Auth project. See the [development guide](docs/development.md) for
environment setup and safe test commands.

```bash
npm ci
cp .env.example .env.local
# Set the local API and browser-safe Supabase project values in .env.local.
npm run dev
```

The app is served at `http://localhost:5182`. `VITE_API_URL=/api/v1` uses the
Vite development proxy to reach `dwmc-api` at `http://localhost:3000`. All
`VITE_*` values are included in browser code; only public Supabase client
configuration belongs there. Never put database credentials, a service-role
key, or other backend secrets in this repository.

## Quality and useful commands

```bash
npm run validate
npm run test
npm run test:coverage
npm run test:e2e
npm run test:e2e:production
npm run test:e2e:signup-disabled
npm run test:vercel-deploy
npm run profile:build
npm run storybook
npm run build-storybook
```

`npm run validate` runs formatting, lint, dependency-boundary checks,
typechecking, Vitest, the production build, and the Storybook build. Playwright
uses isolated Auth/API mocks; it does not require the local API, database, or
live Supabase services. Production-preview smoke tests run against a
previously-built `dist/` artifact. See [Testing](docs/testing.md) for safe
build values and suite details.

## Documentation

- [Architecture](docs/architecture.md) and [routing](docs/frontend-routing.md)
- [Development](docs/development.md), [API integration](docs/api.md), and
  [design system](docs/design-system.md)
- [Security](docs/security.md), [accessibility](docs/accessibility.md), and
  [performance](docs/performance.md)
- [Testing](docs/testing.md), [Storybook](docs/storybook.md), and
  [deployment](docs/deployment.md)
- [Release process](docs/RELEASING.md) and [roadmap](docs/roadmap.md)
- [Shared developer playbook](docs/dev-playbook.md) and
  [engineering audit playbook](docs/engineering-audit-playbook.md)
