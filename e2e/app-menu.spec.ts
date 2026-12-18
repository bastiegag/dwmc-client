import { expect, test } from '@playwright/test'

import { mockAuthenticatedSession } from './auth-fixtures.js'
import { waitForDrawerAnimation } from './form-helpers.js'
import { LoginPage } from './pages/login.page.js'

const signIn = async (page: Parameters<typeof mockAuthenticatedSession>[0]) => {
    await mockAuthenticatedSession(page)
    const loginPage = new LoginPage(page)
    await loginPage.goto()
    await loginPage.login('test@example.com', 'Password123')
}

const openMenu = async (page: Parameters<typeof mockAuthenticatedSession>[0]) => {
    await page.getByRole('button', { name: 'Open menu' }).click()
    const dialog = page.getByRole('dialog', { name: 'Menu' })
    await expect(dialog).toBeVisible()
    await waitForDrawerAnimation(dialog)
    return dialog
}

test.describe('Hamburger menu', () => {
    test.describe('mobile', () => {
        test.use({ viewport: { width: 390, height: 844 } })

        test.beforeEach(async ({ page }) => {
            await signIn(page)
        })

        test('opens a modal drawer, closes with Escape, and restores trigger focus', async ({
            page,
        }) => {
            const trigger = page.locator('button[aria-label="Open menu"]')
            const dialog = await openMenu(page)
            await expect(dialog).toBeVisible()
            await expect(trigger).toHaveAttribute('aria-expanded', 'true')

            const controlsId = await trigger.getAttribute('aria-controls')
            expect(controlsId).toBe(await dialog.getAttribute('id'))
            await expect(dialog.locator(':focus')).toBeVisible()

            await page.keyboard.press('Escape')
            await expect(dialog).toBeHidden()
            await expect(trigger).toHaveAttribute('aria-expanded', 'false')
            await expect(trigger).toBeFocused()
        })

        test('opens with a real upward transition and can be dismissed by swiping the handle', async ({
            page,
        }) => {
            const animation = page.evaluate(
                () =>
                    new Promise<{
                        propertyName: string
                        initialTop: number
                        nextTop: number
                        duration: string
                        isRunning: boolean
                    }>((resolve) => {
                        const onTransitionRun = (event: Event) => {
                            const transition = event as TransitionEvent
                            const target = transition.target
                            if (
                                !(target instanceof HTMLElement) ||
                                target.getAttribute('role') !== 'dialog' ||
                                !target.textContent?.includes('Menu') ||
                                transition.propertyName !== 'translate'
                            ) {
                                return
                            }

                            document.removeEventListener('transitionrun', onTransitionRun, true)
                            const initialTop = target.getBoundingClientRect().top
                            const duration = getComputedStyle(target).transitionDuration
                            const drawerTransition = target
                                .getAnimations()
                                .find(
                                    (animation) =>
                                        animation instanceof CSSTransition &&
                                        animation.transitionProperty === 'translate' &&
                                        animation.playState === 'running',
                                )
                            if (!drawerTransition) {
                                resolve({
                                    propertyName: transition.propertyName,
                                    initialTop,
                                    nextTop: initialTop,
                                    duration,
                                    isRunning: false,
                                })
                                return
                            }

                            void drawerTransition.finished.then(() =>
                                resolve({
                                    propertyName: transition.propertyName,
                                    initialTop,
                                    nextTop: target.getBoundingClientRect().top,
                                    duration,
                                    isRunning: true,
                                }),
                            )
                        }
                        document.addEventListener('transitionrun', onTransitionRun, true)
                    }),
            )

            const trigger = page.locator('button[aria-label="Open menu"]')
            const dialog = await openMenu(page)
            const observedAnimation = await animation

            expect(observedAnimation.propertyName).toBe('translate')
            expect(observedAnimation.duration).toBe('0.3s')
            expect(observedAnimation.isRunning).toBe(true)
            expect(observedAnimation.initialTop).toBeGreaterThan(observedAnimation.nextTop)
            await expect(dialog).toBeVisible()
            await page.waitForTimeout(350)

            const handle = dialog.locator('[data-drawer-handle]')
            const box = await handle.boundingBox()
            expect(box).not.toBeNull()
            if (!box) return

            await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
            await page.mouse.down()
            await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2 + 180, {
                steps: 4,
            })
            await page.mouse.up()

            await expect(dialog).toBeHidden()
            await expect(trigger).toBeFocused()
        })

        test('backdrop dismissal closes only the menu', async ({ page }) => {
            const trigger = page.locator('button[aria-label="Open menu"]')
            const dialog = await openMenu(page)
            const backdrop = page.locator('[role="presentation"][data-open]').last()

            await expect(backdrop).toBeVisible()
            await backdrop.click({ position: { x: 10, y: 10 } })

            await expect(dialog).toBeHidden()
            await expect(trigger).toBeFocused()
        })

        test('navigates to Categories without carrying transaction filters', async ({ page }) => {
            await page.goto('/transactions/list?month=2026-06&search=coffee')
            const trigger = page.locator('button[aria-label="Open menu"]')
            const dialog = await openMenu(page)
            await dialog.getByRole('link', { name: 'Categories' }).click()
            await expect(page).toHaveURL('/categories')
            await expect(dialog).toBeHidden()
            await expect(trigger).toBeFocused()
        })

        test('redirects the old Tools bookmark to Settings and retains the category redirect', async ({
            page,
        }) => {
            await page.goto('/tools?month=2026-06')
            await expect(page).toHaveURL('/tools/settings')
            await expect(page.getByRole('heading', { name: 'Settings', level: 1 })).toBeVisible()

            await page.goto('/tools/categories')
            await expect(page).toHaveURL('/categories')
        })
    })

    test.describe('desktop', () => {
        test.use({ viewport: { width: 1280, height: 800 } })

        test.beforeEach(async ({ page }) => {
            await signIn(page)
        })

        test('keeps the hamburger menu available beside the four primary sections', async ({
            page,
        }) => {
            const sidebar = page.getByRole('navigation', { name: 'Main navigation' })
            await expect(sidebar.getByRole('link')).toHaveCount(4)
            await expect(sidebar.getByRole('link', { name: 'Tools' })).toHaveCount(0)

            const triggerBox = await page.getByRole('button', { name: 'Open menu' }).boundingBox()
            expect(triggerBox?.width).toBeGreaterThanOrEqual(44)
            expect(triggerBox?.height).toBeGreaterThanOrEqual(44)

            const dialog = await openMenu(page)
            await expect(dialog.getByRole('link', { name: 'Categories' })).toBeVisible()
            await expect(dialog.getByRole('link', { name: 'Profile' })).toBeVisible()
            await expect(dialog.getByRole('link', { name: 'Settings' })).toBeVisible()
            await expect(dialog.getByRole('button', { name: 'Logout' })).toBeVisible()
        })
    })
})
