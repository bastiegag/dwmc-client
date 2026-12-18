import { expect, test } from '@playwright/test'

import { mockAuthenticatedSession } from './auth-fixtures.js'
import { LoginPage } from './pages/login.page.js'

test.describe('Profile', () => {
    test('keeps profile controls disabled until a save completes', async ({ page }) => {
        let patchCount = 0
        let releaseResponse: () => void = () => {}
        const responseGate = new Promise<void>((resolve) => {
            releaseResponse = resolve
        })

        await mockAuthenticatedSession(page)
        await page.route(/\/api\/v1\/profile$/, async (route) => {
            if (route.request().method() === 'PATCH') {
                patchCount += 1
                await responseGate
            }

            await route.fulfill({
                status: 200,
                contentType: 'application/json',
                body: JSON.stringify({
                    data: {
                        id: 'profile-1',
                        authUserId: 'mock-user-id',
                        firstName: 'Ada',
                        lastName: 'Lovelace',
                        displayName: 'Grace',
                        preferredCurrency: 'CAD',
                        createdAt: '2026-01-01T00:00:00.000Z',
                        updatedAt: '2026-01-01T00:00:00.000Z',
                    },
                }),
            })
        })

        const loginPage = new LoginPage(page)
        await loginPage.goto()
        await loginPage.login('test@example.com', 'Password123')
        await page.goto('/tools/profile')
        await page.getByLabel('Display name').fill('Grace')
        await page.getByRole('button', { name: 'Save changes' }).click()

        await expect(page.getByRole('button', { name: /saving/i })).toBeDisabled()
        await expect(page.getByLabel('First name')).toBeDisabled()
        expect(patchCount).toBe(1)

        releaseResponse()
        await expect(page.getByText('Profile saved.', { exact: true })).toBeVisible()
        await expect(page.getByText('Profile saved.', { exact: true })).toHaveCount(1)
        await expect(page.getByLabel('Display name')).toHaveValue('Grace')
    })

    test('opens from the hamburger menu and persists an edited display name', async ({ page }) => {
        let displayName = 'Ada'

        await mockAuthenticatedSession(page)
        await page.route(/\/api\/v1\/profile$/, async (route) => {
            if (route.request().method() === 'PATCH') {
                const body = (await route.request().postDataJSON()) as {
                    displayName?: string | null
                }
                displayName = body.displayName ?? ''
            }
            await route.fulfill({
                status: 200,
                contentType: 'application/json',
                body: JSON.stringify({
                    data: {
                        id: 'profile-1',
                        authUserId: 'mock-user-id',
                        firstName: 'Ada',
                        lastName: 'Lovelace',
                        displayName,
                        preferredCurrency: 'CAD',
                        createdAt: '2026-01-01T00:00:00.000Z',
                        updatedAt: '2026-01-01T00:00:00.000Z',
                    },
                }),
            })
        })

        const loginPage = new LoginPage(page)
        await loginPage.goto()
        await loginPage.login('test@example.com', 'Password123')
        await page.getByRole('button', { name: 'Open menu' }).click()
        await page.getByRole('link', { name: /Profile/ }).click()

        await expect(page).toHaveURL(/\/tools\/profile/)
        await expect(page.getByRole('heading', { name: 'Profile', level: 1 })).toBeVisible()

        for (const width of [320, 430, 768, 1280]) {
            await page.setViewportSize({ width, height: 900 })
            await expect(page.getByLabel('Display name')).toBeVisible()
            await expect(page.getByRole('button', { name: 'Save changes' })).toBeVisible()
            expect(
                await page.evaluate(
                    () =>
                        document.documentElement.scrollWidth <=
                        document.documentElement.clientWidth,
                ),
            ).toBe(true)
        }

        await page.getByLabel('Display name').fill('Countess')
        const patchResponse = page.waitForResponse(
            (response) =>
                response.url().endsWith('/api/v1/profile') &&
                response.request().method() === 'PATCH',
        )
        await page.getByRole('button', { name: 'Save changes' }).click()
        await expect((await patchResponse).ok()).toBeTruthy()

        await page.reload()
        await expect(page.getByLabel('Display name')).toHaveValue('Countess')
    })

    test('preserves profile edits and does not report success when the API rejects an update', async ({
        page,
    }) => {
        await mockAuthenticatedSession(page)
        await page.route(/\/api\/v1\/profile$/, async (route) => {
            if (route.request().method() === 'PATCH') {
                return route.fulfill({
                    status: 422,
                    contentType: 'application/json',
                    body: JSON.stringify({
                        error: { code: 'VALIDATION_ERROR', message: 'Profile could not be saved.' },
                    }),
                })
            }

            return route.fulfill({
                status: 200,
                contentType: 'application/json',
                body: JSON.stringify({
                    data: {
                        id: 'profile-1',
                        authUserId: 'mock-user-id',
                        firstName: 'Ada',
                        lastName: 'Lovelace',
                        displayName: 'Ada',
                        preferredCurrency: 'CAD',
                        createdAt: '2026-01-01T00:00:00.000Z',
                        updatedAt: '2026-01-01T00:00:00.000Z',
                    },
                }),
            })
        })

        const loginPage = new LoginPage(page)
        await loginPage.goto()
        await loginPage.login('test@example.com', 'Password123')
        await page.goto('/tools/profile')
        await page.getByLabel('Display name').fill('Countess')
        await page.getByRole('button', { name: 'Save changes' }).click()

        await expect(page.getByRole('alert')).toContainText('Profile could not be saved.')
        await expect(page.getByLabel('Display name')).toHaveValue('Countess')
        await expect(page.getByText('Profile saved.', { exact: true })).toHaveCount(0)
    })
})
