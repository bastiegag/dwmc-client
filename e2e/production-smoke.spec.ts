import { expect, test } from '@playwright/test'

import { mockAuthenticatedSession } from './auth-fixtures'

test.describe('production preview smoke tests', () => {
    test('renders the Login page without startup exceptions', async ({ page }) => {
        const runtimeErrors: Error[] = []
        page.on('pageerror', (error) => runtimeErrors.push(error))

        await page.goto('/login', { waitUntil: 'networkidle' })

        const root = page.locator('#root')
        await expect(root).not.toBeEmpty()
        await expect(page.getByRole('heading', { name: 'Sign in' })).toBeVisible()
        await expect(page.getByRole('heading', { name: 'Welcome back' })).toBeVisible()
        await expect(page.getByLabel('Email')).toBeVisible()
        await expect(page.locator('#password')).toBeVisible()
        await expect(page.getByRole('button', { name: 'Sign in' })).toBeVisible()
        expect(runtimeErrors).toEqual([])
    })

    test('redirects an unauthenticated protected-route visit to Login', async ({ page }) => {
        const runtimeErrors: Error[] = []
        page.on('pageerror', (error) => runtimeErrors.push(error))

        await page.goto('/dashboard', { waitUntil: 'networkidle' })

        await expect(page).toHaveURL(/\/login$/)
        await expect(page.getByRole('heading', { name: 'Welcome back' })).toBeVisible()
        expect(runtimeErrors).toEqual([])
    })

    test('loads an authenticated lazy route with mocked API data', async ({ page }) => {
        const runtimeErrors: Error[] = []
        page.on('pageerror', (error) => runtimeErrors.push(error))
        await mockAuthenticatedSession(page)

        await page.goto('/login', { waitUntil: 'networkidle' })
        await page.getByLabel('Email').fill('test@example.com')
        await page.locator('#password').fill('Password123')
        await page.getByRole('button', { name: 'Sign in' }).click()

        await expect(page).toHaveURL(/\/dashboard$/)
        await expect(page.getByRole('heading', { name: 'Dashboard' })).toBeVisible()
        expect(runtimeErrors).toEqual([])
    })

    test('keeps Signup disabled in the configured production build', async ({ page }) => {
        const runtimeErrors: Error[] = []
        page.on('pageerror', (error) => runtimeErrors.push(error))

        await page.goto('/login', { waitUntil: 'networkidle' })
        await expect(page.getByRole('link', { name: /sign up/i })).toHaveCount(0)

        await page.goto('/signup', { waitUntil: 'networkidle' })
        await expect(page).toHaveURL(/\/login$/)
        await expect(page.getByRole('heading', { name: 'Welcome back' })).toBeVisible()
        expect(runtimeErrors).toEqual([])
    })
})
