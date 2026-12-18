import { expect, test } from '@playwright/test'

import { mockAuthenticatedSession } from './auth-fixtures.js'
import { LoginPage } from './pages/login.page.js'

const timestamp = '2026-06-01T00:00:00.000Z'

const dashboardSummary = {
    month: '2026-06',
    period: { startDate: '2026-06-01T00:00:00.000Z', endDate: '2026-07-01T00:00:00.000Z' },
    totals: {
        incomeTotal: 1250,
        expenseTotal: 325.5,
        transferTotal: 100,
        netTotal: 924.5,
        transactionCount: 4,
    },
    topExpenseCategories: [
        {
            categoryId: 'category-groceries',
            name: 'Groceries',
            icon: 'shopping-bag',
            section: { id: 'section-needs', name: 'Needs', color: 'primary' },
            total: 325.5,
            transactionCount: 3,
            percentage: 100,
        },
    ],
    topIncomeCategories: [],
    accountBreakdown: [],
    recentTransactions: [
        {
            id: 'transaction-groceries',
            type: 'EXPENSE' as const,
            amount: 45.5,
            date: '2026-06-30T12:00:00.000Z',
            merchant: 'Market purchase',
            note: null,
            accountId: 'account-checking',
            categoryId: 'category-groceries',
            account: null,
            category: null,
        },
    ],
}

const dashboardAccounts = [
    {
        id: 'account-default',
        name: 'Main account',
        isSystem: true,
        currentBalance: 1800.1,
        goal: 3000,
        color: 'primary',
        icon: 'wallet',
        createdAt: timestamp,
        updatedAt: timestamp,
    },
    {
        id: 'account-credit',
        name: 'Credit card',
        isSystem: false,
        currentBalance: -50.05,
        goal: 100,
        color: 'destructive',
        icon: 'credit-card',
        createdAt: timestamp,
        updatedAt: timestamp,
    },
    {
        id: 'account-empty',
        name: 'Reserve',
        isSystem: false,
        currentBalance: 0,
        goal: null,
        color: 'secondary',
        icon: 'piggy-bank',
        createdAt: timestamp,
        updatedAt: timestamp,
    },
]

const dashboardBudgets = [
    {
        id: 'budget-groceries',
        budgetSectionId: 'budget-section-household',
        budgetSection: {
            id: 'budget-section-household',
            name: 'Household',
            month: '2026-06',
        },
        month: '2026-06',
        amount: 1000,
        spent: 700,
        remaining: 300,
        progress: 70,
        isOverBudget: false,
        transactionCount: 4,
        createdAt: timestamp,
        updatedAt: timestamp,
        category: {
            id: 'category-groceries',
            name: 'Groceries',
            icon: 'shopping-bag',
            sectionId: 'section-needs',
            section: { id: 'section-needs', name: 'Needs', color: 'primary' },
        },
    },
    {
        id: 'budget-dining',
        budgetSectionId: 'budget-section-household',
        budgetSection: {
            id: 'budget-section-household',
            name: 'Household',
            month: '2026-06',
        },
        month: '2026-06',
        amount: 500,
        spent: 650,
        remaining: -150,
        progress: 130,
        isOverBudget: true,
        transactionCount: 3,
        createdAt: timestamp,
        updatedAt: timestamp,
        category: {
            id: 'category-dining',
            name: 'Dining',
            icon: 'utensils',
            sectionId: 'section-needs',
            section: { id: 'section-needs', name: 'Needs', color: 'primary' },
        },
    },
]

const overview = {
    month: '2026-06',
    totals: {
        incomeTotal: 1250,
        expenseTotal: 325.5,
        transferTotal: 100,
        netTotal: 924.5,
        transactionCount: 4,
    },
    counts: { income: 1, expense: 3, transfer: 0 },
    dailyCashFlow: Array.from({ length: 30 }, (_, index) => {
        const date = `2026-06-${String(index + 1).padStart(2, '0')}`
        return {
            date,
            incomeTotal: index === 14 ? 1250 : 0,
            expenseTotal: index === 14 ? 325.5 : 0,
            transferTotal: index === 14 ? 100 : 0,
            netTotal: index === 14 ? 924.5 : 0,
        }
    }),
    expenseBreakdown: [],
}

test('shows a current financial overview consistent with Accounts and Transactions Overview', async ({
    page,
}) => {
    await page.clock.install({ time: new Date(2026, 5, 15, 12) })
    await mockAuthenticatedSession(page, dashboardSummary)
    await page.route(/\/api\/v1\/accounts(?:\?.*)?$/, (route) =>
        route.fulfill({
            status: 200,
            contentType: 'application/json',
            body: JSON.stringify({ data: dashboardAccounts }),
        }),
    )
    await page.route(/\/api\/v1\/budgets(?:\?.*)?$/, (route) =>
        route.fulfill({
            status: 200,
            contentType: 'application/json',
            body: JSON.stringify({ data: dashboardBudgets }),
        }),
    )
    await page.route(/\/api\/v1\/transactions\/overview(?:\?.*)?$/, (route) =>
        route.fulfill({
            status: 200,
            contentType: 'application/json',
            body: JSON.stringify({ data: overview }),
        }),
    )
    const requestCounts = {
        summary: 0,
        accounts: 0,
        budgets: 0,
        budgetSections: 0,
        overview: 0,
        history: 0,
    }
    const requestedMonths: string[] = []

    const loginPage = new LoginPage(page)
    await loginPage.goto()
    await loginPage.login('test@example.com', 'Password123')

    page.on('request', (request) => {
        if (request.method() !== 'GET') return
        const url = new URL(request.url())
        if (url.pathname.endsWith('/api/v1/summary/monthly')) {
            requestCounts.summary += 1
            requestedMonths.push(url.searchParams.get('month') ?? '')
        }
        if (url.pathname.endsWith('/api/v1/accounts')) requestCounts.accounts += 1
        if (url.pathname.endsWith('/api/v1/budgets')) requestCounts.budgets += 1
        if (url.pathname.endsWith('/api/v1/budget-sections')) requestCounts.budgetSections += 1
        if (url.pathname.endsWith('/api/v1/transactions/overview')) requestCounts.overview += 1
        if (url.pathname.endsWith('/api/v1/transactions')) requestCounts.history += 1
    })

    await page.goto('/dashboard?month=2026-05')
    await expect(page).toHaveURL('/dashboard')
    await expect.poll(() => requestedMonths).toContain('2026-06')
    await expect(page.getByLabel('Go to previous month')).toBeHidden()
    await expect(page.getByLabel('Go to next month')).toBeHidden()

    const dashboardDate = page.locator('#dashboard-heading + p time')
    await expect(dashboardDate).toHaveAttribute('dateTime', '2026-06-15')
    await expect(dashboardDate.locator('..')).toHaveCSS('text-align', 'center')

    const calendar = page.getByRole('region', { name: /calendar for/i })
    await expect(calendar.getByRole('status')).toHaveText('June 2026')
    await expect(calendar.getByRole('button', { name: 'Go to the Previous Month' })).toBeVisible()
    await expect(calendar.getByRole('button', { name: 'Go to the Next Month' })).toBeVisible()

    await expect(page.locator('.recharts-area-curve')).toBeVisible()
    await expect(page.locator('.recharts-line-curve')).toBeVisible()
    await expect(page.locator('.recharts-reference-dot')).toBeVisible()

    const lightCalendarBackground = await calendar.evaluate(
        (element) => getComputedStyle(element).backgroundColor,
    )
    await page.locator('html').evaluate((element) => element.classList.add('dark'))
    await expect
        .poll(() => calendar.evaluate((element) => getComputedStyle(element).backgroundColor))
        .not.toBe(lightCalendarBackground)
    await expect(calendar.getByRole('status')).toHaveText('June 2026')
    await expect(page.locator('.recharts-area-curve')).toBeVisible()
    await expect(page.locator('.recharts-line-curve')).toBeVisible()
    await page.locator('html').evaluate((element) => element.classList.remove('dark'))

    const totalBalance = page.getByText('Total current balance').locator('..')
    await expect(totalBalance).toContainText(/1.*750,05/)
    const incomeMetric = page.getByText('Income this month').locator('..')
    await expect(incomeMetric).toContainText(/1.*250,00/)
    const expensesMetric = page.getByText('Expenses this month').locator('..')
    await expect(expensesMetric).toContainText(/325,50/)
    const cashFlowMetric = page.getByText('Net cash flow this month').locator('..')
    await expect(cashFlowMetric).toContainText(/924,50/)
    const dashboardAccountsList = page.getByRole('list', { name: 'Current account balances' })
    await expect(dashboardAccountsList.getByText('Main account')).toBeVisible()
    await expect(dashboardAccountsList.getByText('Credit card')).toBeVisible()
    await expect(dashboardAccountsList.getByText('Reserve')).toBeVisible()
    await expect(page.getByText('Default')).toBeVisible()
    const budgetProgress = page.getByRole('progressbar', { name: 'Overall budget usage' })
    await expect(budgetProgress).toHaveAttribute('aria-valuetext', '90% used.')
    await expect(budgetProgress).toHaveText('90%')
    await expect(page.getByText('60%')).toBeVisible()
    await expect(page.getByText('-50.1%')).toBeVisible()
    await expect(page.getByRole('heading', { name: 'Top expense categories' })).toHaveCount(0)
    await expect(page.getByText('Market purchase')).toBeVisible()
    await expect
        .poll(() => requestCounts)
        .toMatchObject({
            summary: 1,
            accounts: 1,
            budgets: 1,
            budgetSections: 0,
            overview: 4,
            history: 0,
        })

    await page.getByRole('link', { name: 'View accounts', exact: true }).first().click()
    await expect(page).toHaveURL('/accounts')
    await expect(page.getByText('Total net balance')).toBeVisible()
    await expect(page.getByText(/1.*750,05/)).toBeVisible()
    expect(requestCounts.accounts).toBe(1)

    await page.getByTestId('desktop-sidebar').getByRole('link', { name: 'Dashboard' }).click()
    await page.getByRole('link', { name: 'View budget details' }).click()
    await expect(page).toHaveURL('/budgets/remaining?month=2026-06')
    await expect(page.getByText('Total remaining').locator('..')).toContainText(/150,00/)
    expect(requestCounts.budgets).toBe(1)

    await page.getByTestId('desktop-sidebar').getByRole('link', { name: 'Dashboard' }).click()
    await page.getByRole('link', { name: 'View transaction overview' }).click()
    await expect(page).toHaveURL('/transactions?month=2026-06')
    await expect(page.getByRole('heading', { name: 'Monthly totals' })).toBeVisible()
    const overviewTotals = page.getByRole('heading', { name: 'Monthly totals' }).locator('../..')
    await expect(overviewTotals.getByText('Income', { exact: true }).locator('..')).toContainText(
        /1.*250,00/,
    )
    await expect(overviewTotals.getByText('Expenses', { exact: true }).locator('..')).toContainText(
        /325,50/,
    )
    await expect(
        overviewTotals.getByText('Net cash flow', { exact: true }).locator('..'),
    ).toContainText(/924,50/)
    expect(requestCounts.overview).toBe(4)
    expect(requestCounts.history).toBe(0)

    await page.getByTestId('desktop-sidebar').getByRole('link', { name: 'Dashboard' }).click()
    await page.getByRole('link', { name: 'View all transactions' }).click()
    await expect(page).toHaveURL('/transactions/list?month=2026-06')
    expect(requestCounts.summary).toBe(1)
    expect(requestCounts.accounts).toBe(1)
    expect(requestCounts.budgets).toBe(1)
})

test('canonicalizes Dashboard month state while preserving Transactions and Budgets selection', async ({
    page,
}) => {
    await page.clock.install({ time: new Date(2026, 4, 15, 12) })
    await mockAuthenticatedSession(page)
    await page.route(/\/api\/v1\/transactions(?:\?.*)?$/, (route) =>
        route.fulfill({
            status: 200,
            contentType: 'application/json',
            body: JSON.stringify({
                data: [],
                meta: { page: 1, pageSize: 20, total: 0, totalPages: 0 },
            }),
        }),
    )

    const loginPage = new LoginPage(page)
    await loginPage.goto()
    await loginPage.login('test@example.com', 'Password123')
    await expect(page).toHaveURL('/dashboard')

    await page.goto('/dashboard?month=2026-05')

    await expect(page).toHaveURL('/dashboard')
    await expect(page.getByLabel('Go to previous month')).toBeHidden()

    await page.getByTestId('desktop-sidebar').getByRole('link', { name: 'Transactions' }).click()
    await expect(page).toHaveURL('/transactions')
    await expect(
        page.getByRole('button', { name: 'Open transaction filters: May 2026' }),
    ).toBeVisible()

    await page.getByTestId('desktop-sidebar').getByRole('link', { name: 'Budgets' }).click()
    await expect(page).toHaveURL('/budgets?month=2026-05')
    await expect(page.locator('span[role="status"]').filter({ hasText: 'mai 2026' })).toBeVisible()

    await page.getByTestId('desktop-sidebar').getByRole('link', { name: 'Dashboard' }).click()
    await expect(page).toHaveURL('/dashboard')
    await page.goBack()
    await expect(page).toHaveURL('/budgets?month=2026-05')
    await page.goForward()
    await expect(page).toHaveURL('/dashboard')
})

test('keeps long financial labels and values within responsive dashboard layouts', async ({
    page,
}) => {
    const responsiveSummary = {
        ...dashboardSummary,
        totals: {
            ...dashboardSummary.totals,
            incomeTotal: 0,
            expenseTotal: 123456789.99,
            netTotal: -123456789.99,
        },
        topExpenseCategories: [
            {
                ...dashboardSummary.topExpenseCategories[0],
                name: 'Household essentials and recurring home maintenance expenses',
                total: 123456789.99,
            },
        ],
        accountBreakdown: [
            {
                accountId: 'account-long-name',
                name: 'Primary household chequing account for everyday expenses',
                isSystem: false,
                color: 'destructive',
                icon: 'wallet',
                incomeTotal: 0,
                expenseTotal: 123456789.99,
                transferInTotal: 0,
                transferOutTotal: 0,
                netTotal: -123456789.99,
                transactionCount: 123456,
            },
        ],
        recentTransactions: [
            {
                ...dashboardSummary.recentTransactions[0],
                amount: 123456789.99,
                merchant:
                    'A very long merchant name used to verify responsive transaction descriptions',
            },
        ],
    }

    await mockAuthenticatedSession(page, responsiveSummary)
    await page.route(/\/api\/v1\/accounts(?:\?.*)?$/, (route) =>
        route.fulfill({
            status: 200,
            contentType: 'application/json',
            body: JSON.stringify({
                data: [
                    {
                        ...dashboardAccounts[0],
                        id: 'account-long-name',
                        name: 'Primary household chequing account for everyday expenses',
                        currentBalance: -123456789.99,
                        goal: 200000000,
                    },
                ],
            }),
        }),
    )
    const loginPage = new LoginPage(page)
    await loginPage.goto()
    await loginPage.login('test@example.com', 'Password123')
    await page.goto('/dashboard?month=2026-06')

    await expect(
        page
            .getByRole('list', { name: 'Current account balances' })
            .getByText('Primary household chequing account for everyday expenses'),
    ).toBeVisible()
    await expect(
        page.getByText(
            'A very long merchant name used to verify responsive transaction descriptions',
        ),
    ).toBeVisible()

    for (const width of [320, 390, 430, 768, 1280]) {
        await page.setViewportSize({ width, height: 800 })
        expect(
            await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
        ).toBe(true)

        if (width < 1024) {
            await expect(page.getByTestId('mobile-bottom-nav')).toBeVisible()
        } else {
            await expect(page.getByTestId('mobile-bottom-nav')).toBeHidden()
        }
    }

    await page.setViewportSize({ width: 320, height: 640 })
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight))
    const viewAllLink = page.getByRole('link', { name: /view all transactions/i })
    const navigation = page.getByTestId('mobile-bottom-nav')
    const linkBox = await viewAllLink.boundingBox()
    const navigationBox = await navigation.boundingBox()

    expect(linkBox).not.toBeNull()
    expect(navigationBox).not.toBeNull()
    if (linkBox && navigationBox) {
        expect(linkBox.y + linkBox.height).toBeLessThanOrEqual(navigationBox.y)
    }
})
