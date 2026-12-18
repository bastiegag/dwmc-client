import { expect, test } from '@playwright/test'

import { mockAuthenticatedSession } from './auth-fixtures'

test.describe('Signup disabled', () => {
    test('hides signup while keeping sign-in and password recovery available', async ({ page }) => {
        await page.goto('/login')

        await expect(page.getByRole('link', { name: /sign up/i })).toHaveCount(0)
        await expect(page.getByRole('button', { name: /sign in/i })).toBeVisible()
        await page.getByRole('link', { name: /forgot your password/i }).click()
        await expect(page).toHaveURL('/forgot-password')
        await expect(page.getByLabel('Email')).toBeVisible()
        await expect(page.getByRole('button', { name: /send reset link/i })).toBeVisible()
    })

    test('redirects direct signup navigation without making a registration request', async ({
        page,
    }) => {
        let signupRequestCount = 0
        await page.route(/\/auth\/v1\/signup/, (route) => {
            signupRequestCount += 1
            return route.continue()
        })

        await page.goto('/signup')

        await expect(page).toHaveURL('/login')
        await expect(page.getByRole('heading', { name: /welcome back/i })).toBeVisible()
        await expect(page.getByRole('button', { name: /create account/i })).toHaveCount(0)
        expect(signupRequestCount).toBe(0)
    })

    test('existing users can sign in and access protected routes', async ({ page }) => {
        await mockAuthenticatedSession(page)
        await page.goto('/login')
        await page.getByLabel('Email').fill('test@example.com')
        await page.locator('#password').fill('Password123')
        await page.getByRole('button', { name: /sign in/i }).click()

        await expect(page).toHaveURL('/dashboard')
        await expect(page.getByRole('heading', { name: 'Dashboard' })).toBeVisible()
    })
})
