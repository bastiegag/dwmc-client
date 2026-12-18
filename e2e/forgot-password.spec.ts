import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'

test.describe('Forgot password page', () => {
    test.beforeEach(async ({ page }) => {
        await page.goto('/forgot-password')
    })

    test('shows the forgot password form', async ({ page }) => {
        await expect(page.getByRole('heading', { name: /forgot password/i })).toBeVisible()
        await expect(page.getByLabel('Email')).toBeVisible()
        await expect(page.getByRole('button', { name: /send reset link/i })).toBeVisible()
    })

    test('shows a validation error for an invalid email', async ({ page }) => {
        await page.getByLabel('Email').fill('notanemail')
        await page.getByRole('button', { name: /send reset link/i }).click()
        await expect(page.getByText(/valid email address/i)).toBeVisible()
    })

    test('shows a success toast and redirects to sign in after a valid email', async ({ page }) => {
        await page.route(/\/auth\/v1\/recover/, (route) =>
            route.fulfill({ status: 200, contentType: 'application/json', body: '{}' }),
        )

        await page.getByLabel('Email').fill('test@example.com')
        await page.getByRole('button', { name: /send reset link/i }).click()

        await expect(page).toHaveURL('/login')
        await expect(page.getByText('Reset link sent')).toBeVisible()
    })

    test('has no accessibility violations', async ({ page }) => {
        await page.waitForSelector('main')
        const results = await new AxeBuilder({ page }).analyze()
        expect(results.violations).toEqual([])
    })
})
