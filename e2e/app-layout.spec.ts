import { expect, type Locator, test } from '@playwright/test'

import type { Budget, BudgetSection } from '../src/features/budgets/types/budget.types'
import { mockAuthenticatedSession, mockBudgetApi } from './auth-fixtures.js'
import { LoginPage } from './pages/login.page.js'

const budgetMonth = '2026-06'
const budgetTimestamp = '2026-06-01T00:00:00.000Z'
const mockBudgetSection = {
    id: 'budget-section-food',
    userProfileId: 'mock-user-id',
    name: 'Food',
    month: budgetMonth,
    createdAt: budgetTimestamp,
    updatedAt: budgetTimestamp,
} satisfies BudgetSection
const mockBudget = {
    id: 'budget-groceries',
    budgetSectionId: mockBudgetSection.id,
    budgetSection: {
        id: mockBudgetSection.id,
        name: mockBudgetSection.name,
        month: budgetMonth,
    },
    month: budgetMonth,
    amount: 100,
    spent: 25,
    remaining: 75,
    progress: 25,
    isOverBudget: false,
    transactionCount: 1,
    createdAt: budgetTimestamp,
    updatedAt: budgetTimestamp,
    category: {
        id: 'category-groceries',
        name: 'Groceries',
        icon: 'shopping-cart',
        sectionId: 'section-food',
        section: {
            id: 'section-food',
            name: 'Food categories',
            color: 'success',
        },
    },
} satisfies Budget

test.describe('App Layout', () => {
    test.beforeEach(async ({ page }) => {
        await mockAuthenticatedSession(page)

        const loginPage = new LoginPage(page)
        await loginPage.goto()
        await loginPage.login('test@example.com', 'Password123')
        await expect(page).toHaveURL('/dashboard')
    })

    test('integrates section navigation with the top bar on mobile and desktop', async ({
        page,
    }) => {
        const routes = [
            {
                path: '/transactions?month=2026-06&search=coffee',
                navigation: 'Transactions views',
                activeLink: 'Overview',
                heading: 'Transactions',
            },
            {
                path: '/transactions/list?month=2026-06&search=coffee',
                navigation: 'Transactions views',
                activeLink: 'History',
                heading: 'Transactions',
            },
            {
                path: '/budgets?month=2026-06',
                navigation: 'Budget views',
                activeLink: 'Plan',
                heading: 'Budgets',
            },
            {
                path: '/budgets/remaining?month=2026-06',
                navigation: 'Budget views',
                activeLink: 'Remaining',
                heading: 'Budgets',
            },
        ]

        for (const viewport of [
            { width: 390, height: 844 },
            { width: 1280, height: 720 },
        ]) {
            await page.setViewportSize(viewport)

            for (const route of routes) {
                await page.goto(route.path)

                const topBar = page.getByRole('banner')
                const sectionNavigation = page.getByRole('navigation', { name: route.navigation })
                const heading = page.getByRole('heading', { name: route.heading, exact: true })
                await expect(sectionNavigation).toBeVisible()
                await expect(
                    sectionNavigation.getByRole('link', { name: route.activeLink }),
                ).toHaveAttribute('aria-current', 'page')
                await expect(page.getByRole('navigation', { name: route.navigation })).toHaveCount(
                    1,
                )
                await expect(heading).toBeVisible()

                const [topBarBox, navigationBox, headingBox, topBarStyle, navigationStyle] =
                    await Promise.all([
                        topBar.boundingBox(),
                        sectionNavigation.boundingBox(),
                        heading.boundingBox(),
                        topBar.evaluate((element) => {
                            const style = getComputedStyle(element)
                            return {
                                backgroundColor: style.backgroundColor,
                                color: style.color,
                            }
                        }),
                        sectionNavigation.evaluate((element) => {
                            const style = getComputedStyle(element)
                            return {
                                backgroundColor: style.backgroundColor,
                                color: style.color,
                                marginTop: style.marginTop,
                                borderTopWidth: style.borderTopWidth,
                                borderRadius: style.borderRadius,
                                boxShadow: style.boxShadow,
                            }
                        }),
                    ])

                expect(topBarBox).not.toBeNull()
                expect(navigationBox).not.toBeNull()
                expect(headingBox).not.toBeNull()
                if (!topBarBox || !navigationBox || !headingBox) {
                    throw new Error('Header or page content is missing its layout box.')
                }

                expect(navigationBox.x).toBeCloseTo(topBarBox.x, 1)
                expect(navigationBox.width).toBeCloseTo(topBarBox.width, 1)
                expect(navigationBox.y).toBeCloseTo(topBarBox.y + topBarBox.height, 1)
                expect(navigationBox.y + navigationBox.height).toBeLessThan(headingBox.y)
                expect(navigationStyle.backgroundColor).toBe(topBarStyle.backgroundColor)
                expect(navigationStyle.color).toBe(topBarStyle.color)
                expect(navigationStyle.marginTop).toBe('0px')
                expect(navigationStyle.borderTopWidth).toBe('0px')
                expect(navigationStyle.borderRadius).toBe('0px')
                expect(navigationStyle.boxShadow).toBe('none')
                if (viewport.width >= 1024) {
                    expect(topBarBox.x).toBeGreaterThan(0)
                } else {
                    expect(topBarBox.x).toBe(0)
                }
            }
        }
    })

    test('aligns feature month navigators and first content across responsive layouts', async ({
        page,
    }) => {
        test.setTimeout(90_000)
        const routes = [
            {
                path: '/transactions?month=2026-06',
                navigation: 'Transactions views',
                heading: 'Transactions',
                emptyState: 'No transactions this month',
                contentSelector: 'main section[aria-labelledby="transactions-overview-heading"]',
            },
            {
                path: '/transactions/list?month=2026-06',
                navigation: 'Transactions views',
                heading: 'Transactions',
                emptyState: 'No transactions found',
                contentSelector: 'main section[aria-label="Transaction history"]',
            },
            {
                path: '/budgets?month=2026-06',
                navigation: 'Budget views',
                heading: 'Budgets',
                emptyState: 'No budgets yet',
                contentSelector: 'main section[aria-label="Budget plan page"]',
            },
            {
                path: '/budgets/remaining?month=2026-06',
                navigation: 'Budget views',
                heading: 'Budgets',
                emptyState: 'No budgets to show',
                contentSelector: 'main section[aria-label="Budget remaining page"]',
            },
        ]
        const viewports = [
            { width: 320, height: 800 },
            { width: 390, height: 844 },
            { width: 768, height: 900 },
            { width: 1440, height: 900 },
        ]

        for (const viewport of viewports) {
            await page.setViewportSize(viewport)
            let referenceNavigator: { x: number; y: number; width: number } | null = null

            for (const route of routes) {
                await page.goto(route.path)
                await expect(
                    page.getByRole('heading', { name: route.heading, exact: true }),
                ).toBeVisible()
                await expect(
                    page.getByRole('heading', { name: route.emptyState, exact: true }),
                ).toBeVisible()

                const sectionNavigation = page.getByRole('navigation', {
                    name: route.navigation,
                })
                const previousMonthButton = page.getByRole('button', {
                    name: 'Go to previous month',
                })
                const monthNavigator = previousMonthButton.locator('xpath=..')
                const main = page.getByRole('main')
                const content = page.locator(route.contentSelector)
                const firstVisibleBlock =
                    route.navigation === 'Transactions views' && viewport.width >= 1024
                        ? page.getByRole('button', { name: 'Add transaction', exact: true })
                        : content.locator(':scope > *:not(.sr-only):not([hidden])').first()
                const [
                    navigationBox,
                    monthBox,
                    mainBox,
                    contentBox,
                    firstVisibleBlockBox,
                    padding,
                ] = await Promise.all([
                    sectionNavigation.boundingBox(),
                    monthNavigator.boundingBox(),
                    main.boundingBox(),
                    content.boundingBox(),
                    firstVisibleBlock.boundingBox(),
                    main.evaluate((element) => {
                        const style = getComputedStyle(element)
                        return {
                            left: Number.parseFloat(style.paddingLeft),
                            right: Number.parseFloat(style.paddingRight),
                        }
                    }),
                ])

                expect(navigationBox).not.toBeNull()
                expect(monthBox).not.toBeNull()
                expect(mainBox).not.toBeNull()
                expect(contentBox).not.toBeNull()
                expect(firstVisibleBlockBox).not.toBeNull()
                if (
                    !navigationBox ||
                    !monthBox ||
                    !mainBox ||
                    !contentBox ||
                    !firstVisibleBlockBox
                ) {
                    throw new Error('Expected rendered navigation and page content boxes.')
                }

                expect(
                    Math.abs(monthBox.y - navigationBox.y - navigationBox.height - 16),
                ).toBeLessThan(0.5)
                const contentGap = Math.abs(
                    firstVisibleBlockBox.y - monthBox.y - monthBox.height - 16,
                )
                expect(contentGap, `${route.path} at ${viewport.width}px`).toBeLessThan(0.5)
                expect(Math.abs(monthBox.x - mainBox.x - padding.left)).toBeLessThan(0.5)
                expect(
                    Math.abs(monthBox.width - mainBox.width + padding.left + padding.right),
                ).toBeLessThan(0.5)
                expect(Math.abs(contentBox.x - monthBox.x)).toBeLessThan(0.5)
                expect(Math.abs(contentBox.width - monthBox.width)).toBeLessThan(0.5)

                const currentNavigator = { x: monthBox.x, y: monthBox.y, width: monthBox.width }
                if (referenceNavigator) {
                    expect(Math.abs(currentNavigator.x - referenceNavigator.x)).toBeLessThan(0.5)
                    expect(Math.abs(currentNavigator.y - referenceNavigator.y)).toBeLessThan(0.5)
                    expect(
                        Math.abs(currentNavigator.width - referenceNavigator.width),
                    ).toBeLessThan(0.5)
                } else {
                    referenceNavigator = currentNavigator
                }
            }
        }
    })

    test('keeps navigator spacing aligned during feature loading and error states', async ({
        page,
    }) => {
        test.setTimeout(60_000)

        const expectMonthGap = async (contentBlock: Locator) => {
            const previousMonthButton = page.getByRole('button', {
                name: 'Go to previous month',
            })
            const [monthBox, contentBox] = await Promise.all([
                previousMonthButton.locator('xpath=..').boundingBox(),
                contentBlock.boundingBox(),
            ])

            expect(monthBox).not.toBeNull()
            expect(contentBox).not.toBeNull()
            if (!monthBox || !contentBox) {
                throw new Error('Expected the month navigator and state content to be rendered.')
            }

            expect(Math.abs(contentBox.y - monthBox.y - monthBox.height - 16)).toBeLessThan(0.5)
        }

        const createRequestGate = () => {
            let releaseResponse: () => void = () => {}
            let signalRequestStarted: () => void = () => {}
            const responseGate = new Promise<void>((resolve) => {
                releaseResponse = resolve
            })
            const requestStarted = new Promise<void>((resolve) => {
                signalRequestStarted = resolve
            })

            return {
                responseGate,
                requestStarted,
                releaseResponse,
                signalRequestStarted,
            }
        }

        await page.setViewportSize({ width: 390, height: 844 })
        const overviewGate = createRequestGate()
        let holdOverviewResponse = true
        await page.route(/\/api\/v1\/transactions\/overview(?:\?.*)?$/, async (route) => {
            if (holdOverviewResponse) {
                holdOverviewResponse = false
                overviewGate.signalRequestStarted()
                await overviewGate.responseGate
            }
            await route.fulfill({
                status: 503,
                contentType: 'application/json',
                body: JSON.stringify({ error: { message: 'Overview unavailable' } }),
            })
        })

        await page.goto('/transactions?month=2026-06')
        await overviewGate.requestStarted
        const overviewLoading = page.getByText('Loading monthly overview').locator('xpath=..')
        await expect(overviewLoading).toBeVisible()
        await expectMonthGap(overviewLoading)
        overviewGate.releaseResponse()

        const overviewError = page.getByRole('alert')
        await expect(overviewError).toContainText('Could not load transaction overview', {
            timeout: 15_000,
        })
        await expectMonthGap(overviewError)

        await page.goto('/dashboard')
        const budgetGate = createRequestGate()
        let holdBudgetResponse = true
        await page.route(/\/api\/v1\/budgets(?:\?.*)?$/, async (route) => {
            if (holdBudgetResponse) {
                holdBudgetResponse = false
                budgetGate.signalRequestStarted()
                await budgetGate.responseGate
            }
            await route.fulfill({
                status: 503,
                contentType: 'application/json',
                body: JSON.stringify({ error: { message: 'Budgets unavailable' } }),
            })
        })

        await page.goto('/budgets?month=2026-06')
        await budgetGate.requestStarted
        const budgetLoading = page.getByText('Loading budgets').locator('xpath=..')
        await expect(budgetLoading).toBeVisible()
        await expectMonthGap(budgetLoading)
        budgetGate.releaseResponse()

        const budgetError = page.getByRole('alert')
        await expect(budgetError).toContainText('Could not load budgets', { timeout: 15_000 })
        await expectMonthGap(budgetError)
    })

    test.describe('Mobile viewport', () => {
        test.use({ viewport: { width: 375, height: 667 } })

        test('shows the mobile bottom navigation', async ({ page }) => {
            await expect(page.getByTestId('mobile-bottom-nav')).toBeVisible()
            await expect(page.getByTestId('desktop-sidebar')).not.toBeVisible()
            await expect(page.getByRole('button', { name: 'Open menu' })).toBeVisible()
        })

        test('floating action button opens the transaction dialog on the dashboard', async ({
            page,
        }) => {
            const opener = page.getByTestId('primary-action-button')
            await opener.click()
            const dialog = page.getByRole('dialog', { name: 'New Transaction' })
            await expect(dialog).toBeVisible()
            await expect(dialog.locator(':focus')).toBeVisible()

            const focusable = dialog.locator(
                'button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), a[href]',
            )
            const first = focusable.first()
            const last = focusable.last()
            await last.focus()
            await page.keyboard.press('Tab')
            await expect(first).toBeFocused()

            await first.focus()
            await page.keyboard.press('Shift+Tab')
            await expect(last).toBeFocused()

            await page.keyboard.press('Escape')
            await expect(dialog).not.toBeVisible()
            await expect(opener).toBeFocused()
        })

        test('keeps budget creation scoped to Plan sections', async ({ page }) => {
            await mockBudgetApi(page, {
                budgetSections: [mockBudgetSection],
                budgets: [mockBudget],
            })
            await page.goto(`/budgets?month=${budgetMonth}`)

            const planLink = page.getByRole('link', { name: 'Plan' })
            await expect(planLink).toHaveAttribute('aria-current', 'page')
            await expect(page.getByTestId('primary-action-button')).toHaveCount(0)

            const foodSection = page.getByRole('region', { name: 'Food' })
            await expect(foodSection.getByText('Groceries')).toBeVisible()
            await foodSection.getByRole('button', { name: 'Add category to Food budget' }).click()

            const budgetDialog = page.getByRole('dialog', { name: 'New Budget' })
            await expect(budgetDialog).toBeVisible()
            await expect(budgetDialog).toContainText('Food')
            await budgetDialog.getByRole('button', { name: 'Close budget dialog' }).click()

            const remainingLink = page.getByRole('link', { name: 'Remaining' })
            await remainingLink.click()
            await expect(remainingLink).toHaveAttribute('aria-current', 'page')
            await expect(page.getByTestId('primary-action-button')).toHaveCount(0)
            await expect(page.getByRole('button', { name: 'Add section' })).toHaveCount(0)
            await expect(
                page.getByRole('button', { name: 'Add category to Food budget' }),
            ).toHaveCount(0)
            await expect(page.getByRole('heading', { name: 'Food', level: 2 })).toBeVisible()
        })

        test('keeps the floating action accessible on the right', async ({ page }) => {
            for (const width of [375, 390, 430, 768]) {
                await page.setViewportSize({ width, height: 844 })
                const navigation = page.getByTestId('mobile-bottom-nav')
                const action = page.getByTestId('primary-action-button')

                await expect(navigation).toBeVisible()
                await expect(action).toBeVisible()
                await expect(action).toBeEnabled()

                const navigationBox = await navigation.boundingBox()
                const actionBox = await action.boundingBox()
                const linkBoxes = await Promise.all(
                    (await navigation.getByRole('link').all()).map((link) => link.boundingBox()),
                )

                expect(navigationBox).not.toBeNull()
                expect(actionBox).not.toBeNull()
                expect(linkBoxes).toHaveLength(4)
                expect(linkBoxes.every((box) => box !== null)).toBe(true)

                if (!navigationBox || !actionBox || linkBoxes.some((box) => box === null)) {
                    continue
                }

                const viewport = page.viewportSize()
                const actionRight = actionBox.x + actionBox.width
                const actionBottom = actionBox.y + actionBox.height
                const navigationBottom = navigationBox.y + navigationBox.height

                expect(actionBox.width).toBeGreaterThanOrEqual(44)
                expect(actionBox.height).toBeGreaterThanOrEqual(44)
                expect(actionBox.x + actionBox.width / 2).toBeGreaterThan(width / 2)
                expect(actionBox.x).toBeGreaterThanOrEqual(0)
                expect(actionRight).toBeLessThanOrEqual(viewport?.width ?? width)
                expect(actionBox.y).toBeGreaterThanOrEqual(0)
                expect(actionBottom).toBeLessThanOrEqual(viewport?.height ?? 844)
                expect(actionBottom <= navigationBox.y || actionBox.y >= navigationBottom).toBe(
                    true,
                )

                for (const linkBox of linkBoxes) {
                    expect(linkBox!.width).toBeGreaterThanOrEqual(44)
                    expect(linkBox!.height).toBeGreaterThanOrEqual(44)
                }
            }
        })
    })

    test.describe('Intermediate viewport widths', () => {
        test('avoids horizontal overflow at 430px', async ({ page }) => {
            await page.setViewportSize({ width: 430, height: 844 })
            await expect(page).toHaveURL('/dashboard')

            const overflow = await page.evaluate(() => ({
                documentWidth: document.documentElement.scrollWidth,
                viewportWidth: document.documentElement.clientWidth,
            }))

            expect(overflow.documentWidth).toBeLessThanOrEqual(overflow.viewportWidth)
        })

        test('avoids horizontal overflow at 768px', async ({ page }) => {
            await page.setViewportSize({ width: 768, height: 900 })
            await expect(page).toHaveURL('/dashboard')

            const overflow = await page.evaluate(() => ({
                documentWidth: document.documentElement.scrollWidth,
                viewportWidth: document.documentElement.clientWidth,
            }))

            expect(overflow.documentWidth).toBeLessThanOrEqual(overflow.viewportWidth)
        })
    })

    test.describe('Desktop viewport', () => {
        test.use({ viewport: { width: 1280, height: 720 } })

        test('skip link targets the focusable main content', async ({ page }) => {
            const skipLink = page.getByRole('link', { name: 'Skip to main content' })
            await expect(page.getByTestId('desktop-sidebar')).toBeAttached()
            await page.evaluate(() => {
                ;(document.activeElement as HTMLElement | null)?.blur()
            })
            await page.keyboard.press('Tab')

            await expect(skipLink).toBeFocused()
            await expect(skipLink).toHaveAttribute('href', '#main-content')
            const hasVisibleFocus = await skipLink.evaluate((element) => {
                const style = getComputedStyle(element)
                return (
                    (style.outlineStyle !== 'none' && style.outlineWidth !== '0px') ||
                    style.boxShadow !== 'none'
                )
            })
            expect(hasVisibleFocus).toBe(true)
            await page.keyboard.press('Enter')

            await expect(page).toHaveURL(/#main-content$/)
            await expect(page.locator('#main-content')).toHaveAttribute('tabindex', '-1')
        })

        test('supports keyboard selection in the transaction form', async ({ page }) => {
            await page.setViewportSize({ width: 390, height: 844 })
            await page.getByTestId('primary-action-button').focus()
            await page.keyboard.press('Enter')

            const dialog = page.getByRole('dialog', { name: 'New Transaction' })
            await expect(dialog).toBeVisible()
            const type = dialog.getByRole('radiogroup', { name: 'Type' })
            const expense = type.getByRole('radio', { name: 'Expense' })
            await expense.focus()
            await page.keyboard.press('ArrowRight')

            await expect(type.getByRole('radio', { name: 'Transfer' })).toHaveAttribute(
                'aria-checked',
                'true',
            )
            await expect(dialog.getByRole('button', { name: /^From account:/ })).toBeVisible()
            await expect(dialog.getByRole('button', { name: /^To account:/ })).toBeVisible()
        })

        test('shows the desktop sidebar', async ({ page }) => {
            await expect(page.getByTestId('desktop-sidebar')).toBeVisible()
            await expect(page.getByTestId('mobile-bottom-nav')).not.toBeVisible()
            const navigation = page.getByRole('navigation', { name: 'Main navigation' })
            await expect(navigation.getByRole('link')).toHaveCount(4)
            for (const section of ['Dashboard', 'Transactions', 'Budgets', 'Accounts']) {
                await expect(navigation.getByRole('link', { name: section })).toBeVisible()
            }
            await expect(navigation.getByRole('link', { name: 'Tools' })).toHaveCount(0)
            await expect(page.getByRole('button', { name: 'Open menu' })).toBeVisible()
        })

        test('month navigator updates the Transactions URL', async ({ page }) => {
            await page.goto('/transactions?month=2026-12')

            await page.getByLabel('Go to next month').click()
            await expect(page).toHaveURL('/transactions?month=2027-01')
        })

        test('monthly navigation replaces history instead of adding month entries', async ({
            page,
        }) => {
            await page.goto('/budgets?month=2026-05')
            const historyLength = await page.evaluate(() => window.history.length)

            await page.getByLabel('Go to next month').click()

            await expect(page).toHaveURL('/budgets?month=2026-06')
            await expect.poll(() => page.evaluate(() => window.history.length)).toBe(historyLength)
        })

        test('does not render a month navigator on the Dashboard', async ({ page }) => {
            await page.goto('/dashboard?month=2026-12')

            await expect(page).toHaveURL('/dashboard')
            await expect(page.getByLabel('Go to previous month')).toBeHidden()
            await expect(page.getByLabel('Go to next month')).toBeHidden()
        })
    })
})
