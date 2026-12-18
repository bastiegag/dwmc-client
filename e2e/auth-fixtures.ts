import type { Page } from '@playwright/test'

import type { Budget, BudgetSection } from '../src/features/budgets/types/budget.types'
import type { MonthlySummary } from '../src/features/dashboard/types/summary.types'
import type { TransactionOverview } from '../src/features/transactions/types/transaction.types'

export const MOCK_ACCESS_TOKEN =
    'eyJhbGciOiJub25lIiwidHlwIjoiSldUIn0.eyJzdWIiOiJtb2NrLXVzZXItaWQiLCJhdWQiOiJhdXRoZW50aWNhdGVkIiwiZXhwIjoyMDAwMDAwMDAwfQ.'

export const MOCK_SESSION = {
    access_token: MOCK_ACCESS_TOKEN,
    token_type: 'bearer',
    expires_in: 3600,
    refresh_token: 'mock-refresh-token',
    user: {
        id: 'mock-user-id',
        email: 'test@example.com',
        aud: 'authenticated',
        created_at: '2026-01-01T00:00:00.000Z',
    },
}

const MOCK_SUMMARY: MonthlySummary = {
    month: '2026-01',
    period: {
        startDate: '2026-01-01T00:00:00.000Z',
        endDate: '2026-02-01T00:00:00.000Z',
    },
    totals: {
        incomeTotal: 1000,
        expenseTotal: 250,
        transferTotal: 0,
        netTotal: 750,
        transactionCount: 1,
    },
    topExpenseCategories: [],
    topIncomeCategories: [],
    accountBreakdown: [],
    recentTransactions: [],
}

const createEmptyTransactionOverview = (month: string): TransactionOverview => {
    const [year, monthNumber] = month.split('-').map(Number)
    const daysInMonth = new Date(Date.UTC(year ?? 2026, monthNumber ?? 1, 0)).getUTCDate()

    return {
        month,
        totals: {
            incomeTotal: 0,
            expenseTotal: 0,
            transferTotal: 0,
            netTotal: 0,
            transactionCount: 0,
        },
        counts: { income: 0, expense: 0, transfer: 0 },
        dailyCashFlow: Array.from({ length: daysInMonth }, (_, index) => {
            const date = `${month}-${String(index + 1).padStart(2, '0')}`
            return {
                date,
                incomeTotal: 0,
                expenseTotal: 0,
                transferTotal: 0,
                netTotal: 0,
            }
        }),
        expenseBreakdown: [],
    }
}

type MockBudgetData = {
    budgetSections?: BudgetSection[]
    budgets?: Budget[]
}

export const mockBudgetApi = async (
    page: Page,
    { budgetSections = [], budgets = [] }: MockBudgetData = {},
) => {
    await page.route(/\/api\/v1\/budgets(?:\?.*)?$/, (route) => {
        const url = new URL(route.request().url())
        const month = url.searchParams.get('month')
        const categoryId = url.searchParams.get('categoryId')
        const data = budgets.filter(
            (budget) =>
                (!month || budget.month === month) &&
                (!categoryId || budget.category.id === categoryId),
        )
        return route.fulfill({
            status: 200,
            contentType: 'application/json',
            body: JSON.stringify({ data }),
        })
    })
    await page.route(/\/api\/v1\/budget-sections(?:\?.*)?$/, (route) => {
        const month = new URL(route.request().url()).searchParams.get('month')
        const data = budgetSections.filter((section) => !month || section.month === month)
        return route.fulfill({
            status: 200,
            contentType: 'application/json',
            body: JSON.stringify({ data, nextCursor: null }),
        })
    })
}

export const mockAuthenticatedSession = async (
    page: Page,
    summary = MOCK_SUMMARY,
    budgetData: MockBudgetData = {},
) => {
    await page.route('**/auth/v1/token*', (route) =>
        route.fulfill({
            status: 200,
            contentType: 'application/json',
            body: JSON.stringify(MOCK_SESSION),
        }),
    )
    await page.route('**/auth/v1/user*', (route) =>
        route.fulfill({
            status: 200,
            contentType: 'application/json',
            body: JSON.stringify(MOCK_SESSION.user),
        }),
    )
    await page.route(/\/api\/v1\/summary\/monthly(?:\?.*)?$/, (route) =>
        route.fulfill({
            status: 200,
            contentType: 'application/json',
            body: JSON.stringify({ data: summary }),
        }),
    )
    await page.route(/\/api\/v1\/transactions\/overview(?:\?.*)?$/, (route) => {
        const month = new URL(route.request().url()).searchParams.get('month') ?? '2026-01'
        return route.fulfill({
            status: 200,
            contentType: 'application/json',
            body: JSON.stringify({ data: createEmptyTransactionOverview(month) }),
        })
    })
    await page.route(/\/api\/v1\/accounts(?:\?.*)?$/, (route) =>
        route.fulfill({
            status: 200,
            contentType: 'application/json',
            body: JSON.stringify({ data: [] }),
        }),
    )
    await page.route(/\/api\/v1\/sections(?:\?.*)?$/, (route) =>
        route.fulfill({
            status: 200,
            contentType: 'application/json',
            body: JSON.stringify({ data: [], nextCursor: null }),
        }),
    )
    await mockBudgetApi(page, budgetData)
    await page.route(/\/api\/v1\/transactions(?:\?.*)?$/, (route) =>
        route.fulfill({
            status: 200,
            contentType: 'application/json',
            body: JSON.stringify({
                data: [],
                meta: { page: 1, pageSize: 25, total: 0, totalPages: 0 },
            }),
        }),
    )
    await page.route('**/auth/v1/logout*', (route) => route.fulfill({ status: 204, body: '' }))
}

export const mockPasswordRecoverySession = async (
    page: Page,
    { weakPassword = false }: { weakPassword?: boolean } = {},
) => {
    await page.route('**/auth/v1/token*', (route) =>
        route.fulfill({
            status: 200,
            contentType: 'application/json',
            body: JSON.stringify(MOCK_SESSION),
        }),
    )
    await page.route('**/auth/v1/user*', (route) =>
        route.request().method() === 'PUT'
            ? weakPassword
                ? route.fulfill({
                      status: 422,
                      contentType: 'application/json',
                      body: JSON.stringify({
                          error_code: 'weak_password',
                          msg: 'Password found in breach database',
                          weak_password: {
                              reasons: ['password_found_in_breach_database'],
                              message: 'Password found in breach database',
                          },
                      }),
                  })
                : route.fulfill({
                      status: 200,
                      contentType: 'application/json',
                      body: JSON.stringify(MOCK_SESSION.user),
                  })
            : route.fulfill({
                  status: 200,
                  contentType: 'application/json',
                  body: JSON.stringify(MOCK_SESSION.user),
              }),
    )
}

export const recoveryHash = () =>
    `#access_token=${MOCK_ACCESS_TOKEN}&refresh_token=mock-refresh-token&expires_in=3600&expires_at=${Math.floor(Date.now() / 1000) + 3600}&token_type=bearer&type=recovery`
