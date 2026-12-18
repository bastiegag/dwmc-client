import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'

import { mockAuthenticatedSession } from './auth-fixtures'

test.describe('Signup page', () => {
    test.beforeEach(async ({ page }) => {
        await page.goto('/signup')
    })

    test('shows the create account form', async ({ page }) => {
        await expect(page.getByRole('heading', { name: /create an account/i })).toBeVisible()
        await expect(page.getByLabel('Email')).toBeVisible()
        await expect(page.locator('#password')).toBeVisible()
        await expect(page.locator('#confirmPassword')).toBeVisible()
        await expect(page.getByRole('button', { name: /create account/i })).toBeVisible()
        await expect(
            page.getByText(/use at least 8 characters, including an uppercase letter/i),
        ).toBeVisible()
    })

    test('shows a validation error when submitted empty', async ({ page }) => {
        await page.getByRole('button', { name: /create account/i }).click()
        await expect(page.getByText(/email is required/i)).toBeVisible()
    })

    test('shows an error when passwords do not match', async ({ page }) => {
        await page.getByLabel('Email').fill('test@example.com')
        await page.locator('input[name="password"]').fill('Password123!')
        await page.locator('input[name="confirmPassword"]').fill('Different123')
        await page.getByRole('button', { name: /create account/i }).click()
        await expect(page.getByText(/passwords do not match/i)).toBeVisible()
    })

    test('rejects a password without a special character before an auth request', async ({
        page,
    }) => {
        let requestCount = 0
        await page.route(/\/auth\/v1\/signup/, (route) => {
            requestCount += 1
            return route.continue()
        })

        await page.getByLabel('Email').fill('new@example.com')
        await page.locator('input[name="password"]').fill('Password123')
        await page.locator('input[name="confirmPassword"]').fill('Password123')
        await page.getByRole('button', { name: /create account/i }).click()

        await expect(
            page.getByText(/password must contain at least one special character/i),
        ).toBeVisible()
        expect(requestCount).toBe(0)
    })

    test('shows an actionable error when Supabase rejects a weak password', async ({ page }) => {
        await page.route(/\/auth\/v1\/signup/, (route) =>
            route.fulfill({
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
            }),
        )

        await page.getByLabel('Email').fill('new@example.com')
        await page.locator('input[name="password"]').fill('Password123!')
        await page.locator('input[name="confirmPassword"]').fill('Password123!')
        await page.getByRole('button', { name: /create account/i }).click()

        const password = page.locator('#password')
        await expect(password).toHaveAttribute('aria-invalid', 'true')
        await expect(
            page.getByText(/this password does not meet the security requirements/i),
        ).toBeVisible()
        await expect(page.getByText(/password found in breach database/i)).not.toBeVisible()
    })

    test('shows a success message after account creation', async ({ page }) => {
        await page.route(/\/auth\/v1\/signup/, (route) =>
            route.fulfill({
                status: 200,
                contentType: 'application/json',
                body: JSON.stringify({
                    id: 'new-user-id',
                    email: 'new@example.com',
                    aud: 'authenticated',
                    created_at: new Date().toISOString(),
                }),
            }),
        )

        await page.getByLabel('Email').fill('new@example.com')
        await page.locator('input[name="password"]').fill('Password123!')
        await page.locator('input[name="confirmPassword"]').fill('Password123!')
        await page.getByRole('button', { name: /create account/i }).click()

        await expect(page.getByRole('status')).toHaveText(
            'Account created! Please check your email to verify your account before signing in.',
        )
        await expect(page.getByRole('link', { name: /back to sign in/i })).toHaveAttribute(
            'href',
            '/login',
        )
        await expect(page.getByText(/account created/i)).toHaveCount(1)
        await expect(page.getByRole('link', { name: /back to sign in/i })).toBeVisible()
        await page.getByRole('link', { name: /back to sign in/i }).click()
        await expect(page).toHaveURL('/login')
    })

    test('redirects authenticated signup responses to the dashboard', async ({ page }) => {
        await mockAuthenticatedSession(page)
        await page.route(/\/auth\/v1\/signup/, (route) =>
            route.fulfill({
                status: 200,
                contentType: 'application/json',
                body: JSON.stringify({
                    access_token: 'mock-access-token',
                    refresh_token: 'mock-refresh-token',
                    token_type: 'bearer',
                    expires_in: 3600,
                    user: {
                        id: 'new-user-id',
                        email: 'new@example.com',
                        aud: 'authenticated',
                        created_at: new Date().toISOString(),
                    },
                }),
            }),
        )

        await page.getByLabel('Email').fill('new@example.com')
        await page.locator('input[name="password"]').fill('Password123!')
        await page.locator('input[name="confirmPassword"]').fill('Password123!')
        await page.getByRole('button', { name: /create account/i }).click()

        await expect(page).toHaveURL('/dashboard')
        await expect(page.getByText(/verify your account before signing in/i)).not.toBeVisible()
    })

    test('"Sign in" link navigates to /login', async ({ page }) => {
        await page.getByRole('link', { name: /sign in/i }).click()
        await expect(page).toHaveURL('/login')
    })

    test('has no accessibility violations', async ({ page }) => {
        await page.waitForSelector('main')
        const results = await new AxeBuilder({ page }).analyze()
        expect(results.violations).toEqual([])
    })
})
