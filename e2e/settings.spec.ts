import { expect, test } from '@playwright/test'

import { mockAuthenticatedSession } from './auth-fixtures.js'
import { LoginPage } from './pages/login.page.js'

test.describe('Settings', () => {
    test('supports desktop theme selection with keyboard navigation', async ({ page }) => {
        await page.setViewportSize({ width: 1280, height: 900 })
        await mockAuthenticatedSession(page)

        const loginPage = new LoginPage(page)
        await loginPage.goto()
        await loginPage.login('test@example.com', 'Password123')
        await page.goto('/tools/settings')

        const themeSelect = page.getByRole('combobox', { name: 'Theme' })
        await themeSelect.focus()
        await page.keyboard.press('Enter')
        await expect(page.getByRole('option', { name: /^System/ })).toBeVisible()
        await page.keyboard.press('ArrowDown')
        await page.keyboard.press('ArrowDown')
        await page.keyboard.press('Enter')

        await expect(themeSelect).toContainText('Dark')
        await expect(themeSelect).toBeFocused()
        await expect(page.locator('html')).toHaveClass(/dark/)
    })

    test('keeps mobile keyboard navigation pending until theme activation', async ({ page }) => {
        await page.setViewportSize({ width: 390, height: 844 })
        await mockAuthenticatedSession(page)

        const loginPage = new LoginPage(page)
        await loginPage.goto()
        await loginPage.login('test@example.com', 'Password123')
        await page.goto('/tools/settings')

        const themeTrigger = page.getByRole('button', { name: 'Theme: System' })
        await themeTrigger.focus()
        await page.keyboard.press('Enter')

        const drawer = page.getByRole('dialog', { name: 'Select theme' })
        await expect(drawer).toBeVisible()
        const system = drawer.getByRole('radio', { name: /^System/ })
        await system.focus()
        await page.keyboard.press('ArrowDown')
        await page.keyboard.press('ArrowDown')

        await expect(drawer).toBeVisible()
        await expect(page.locator('#theme')).toHaveText('System')

        await page.keyboard.press('Escape')
        await expect(themeTrigger).toBeFocused()
        await expect(themeTrigger).toHaveText('System')

        await page.keyboard.press('Enter')
        await expect(drawer).toBeVisible()
        await drawer.getByRole('radio', { name: /^System/ }).focus()
        await page.keyboard.press('ArrowDown')
        await page.keyboard.press('ArrowDown')
        await page.keyboard.press('Enter')

        await expect(page.getByRole('button', { name: 'Theme: Dark' })).toBeFocused()
        await expect(page.locator('html')).toHaveClass(/dark/)
    })

    test('changes the theme and preserves it after refresh', async ({ page }) => {
        await mockAuthenticatedSession(page)

        const loginPage = new LoginPage(page)
        await loginPage.goto()
        await loginPage.login('test@example.com', 'Password123')
        await page.getByRole('button', { name: 'Open menu' }).click()
        await page.getByRole('link', { name: /Settings/ }).click()

        await expect(page).toHaveURL(/\/tools\/settings/)
        await expect(page.getByRole('heading', { name: 'Settings', level: 1 })).toBeVisible()
        const themeSelect = page.getByRole('combobox', { name: 'Theme' })
        await expect(themeSelect).toContainText('System')
        await themeSelect.click()
        await page.getByRole('option', { name: /^Dark/ }).click()
        await expect(themeSelect).toContainText('Dark')
        await expect(page.locator('html')).toHaveClass(/dark/)

        await page.reload()

        await expect(page.getByRole('combobox', { name: 'Theme' })).toContainText('Dark')
        await expect(page.locator('html')).toHaveClass(/dark/)
    })

    test('keeps theme controls usable without overflow at responsive viewports', async ({
        page,
    }) => {
        await mockAuthenticatedSession(page)

        const loginPage = new LoginPage(page)
        await loginPage.goto()
        await loginPage.login('test@example.com', 'Password123')
        await page.goto('/tools/settings')
        await expect(page.getByRole('heading', { name: 'Settings', level: 1 })).toBeVisible()

        for (const width of [320, 430, 768, 1280]) {
            await page.setViewportSize({ width, height: 900 })

            if (width <= 1023) {
                const themeTrigger = page.getByRole('button', { name: /^Theme:/ })
                await expect(themeTrigger).toBeVisible()

                if (width === 320) {
                    await themeTrigger.click()
                    const themeDrawer = page.getByRole('dialog', { name: 'Select theme' })
                    await expect(themeDrawer.getByRole('radio', { name: /^Light/ })).toBeVisible()
                    await expect(themeDrawer.getByRole('radio', { name: /^Dark/ })).toBeVisible()
                    await expect(themeDrawer.getByRole('radio', { name: /^System/ })).toBeVisible()
                    await themeDrawer.getByRole('radio', { name: /^Dark/ }).click()
                    await expect(page.getByRole('button', { name: 'Theme: Dark' })).toBeVisible()
                }
            } else {
                const themeSelect = page.getByRole('combobox', { name: 'Theme' })
                await expect(themeSelect).toBeVisible()
                await expect(themeSelect).toContainText('Dark')
            }

            expect(
                await page.evaluate(
                    () =>
                        document.documentElement.scrollWidth <=
                        document.documentElement.clientWidth,
                ),
            ).toBe(true)
        }
    })
})
