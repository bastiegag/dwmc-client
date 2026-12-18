import { expect, test } from '@playwright/test'

import { mockAuthenticatedSession } from './auth-fixtures.js'
import { LoginPage } from './pages/login.page.js'

test.describe('Logout', () => {
    test('removes protected UI and prevents access after signing out', async ({ page }) => {
        await mockAuthenticatedSession(page)

        const loginPage = new LoginPage(page)
        await loginPage.goto()
        await loginPage.login('test@example.com', 'Password123')
        await expect(page).toHaveURL('/dashboard')
        await expect(page.getByText('Income this month', { exact: true })).toBeVisible()

        await page.getByRole('button', { name: 'Open menu' }).click()
        await page.getByRole('button', { name: 'Logout' }).click()
        await expect(page).toHaveURL('/login')
        await expect(page.getByRole('heading', { name: /welcome back/i })).toBeVisible()

        await page.goto('/dashboard')
        await expect(page).toHaveURL('/login')
        await expect(page.getByText(/total income/i)).not.toBeVisible()
    })

    test('does not show a previous user summary after a new session starts', async ({ page }) => {
        let summary = {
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
        await mockAuthenticatedSession(page, summary)
        await page.route(/\/api\/v1\/summary\/monthly(?:\?.*)?$/, (route) =>
            route.fulfill({
                status: 200,
                contentType: 'application/json',
                body: JSON.stringify({ data: summary }),
            }),
        )

        const loginPage = new LoginPage(page)
        await loginPage.goto()
        await loginPage.login('test@example.com', 'Password123')
        await expect(page).toHaveURL('/dashboard')
        const incomeMetric = page.getByText('Income this month', { exact: true }).locator('..')
        await expect(incomeMetric).toContainText(/1.?000/)

        await page.getByRole('button', { name: 'Open menu' }).click()
        await page.getByRole('button', { name: 'Logout' }).click()
        await expect(page).toHaveURL('/login')

        summary = { ...summary, totals: { ...summary.totals, incomeTotal: 25 } }
        await loginPage.login('test@example.com', 'Password123')
        await expect(page).toHaveURL('/dashboard')
        await expect(incomeMetric).toContainText(/25/)
        await expect(incomeMetric).not.toContainText(/1.?000/)
    })
})
