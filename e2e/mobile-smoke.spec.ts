import { expect, test } from '@playwright/test'

import { mockAuthenticatedSession } from './auth-fixtures.js'
import { observeNestedDrawerTransition, waitForDrawerAnimation } from './form-helpers.js'
import { LoginPage } from './pages/login.page.js'

test('mobile users can navigate and safely cancel a transaction form', async ({ page }) => {
    await page.clock.install({ time: new Date(2026, 7, 15, 12) })
    await mockAuthenticatedSession(page)

    const loginPage = new LoginPage(page)
    await loginPage.goto()
    await loginPage.login('test@example.com', 'Password123')

    await expect(page.getByTestId('mobile-bottom-nav')).toBeVisible()
    await page.goto('/dashboard?month=2026-08')
    await page.getByTestId('mobile-bottom-nav').getByRole('link', { name: 'Transactions' }).click()
    await expect(page).toHaveURL('/transactions')
    await expect(
        page.getByTestId('mobile-bottom-nav').getByRole('link', { name: 'Transactions' }),
    ).toHaveAttribute('aria-current', 'page')

    await page.getByTestId('primary-action-button').click()
    const dialog = page.getByRole('dialog', { name: 'New Transaction' })
    await expect(dialog).toBeVisible()
    await dialog.getByLabel('Note (optional)').scrollIntoViewIfNeeded()
    await expect(dialog.getByRole('heading', { name: 'New Transaction' })).toBeInViewport()
    await expect(dialog.getByRole('button', { name: 'Save' })).toBeInViewport()
    await dialog.getByRole('button', { name: 'Close transaction dialog' }).click()
    await expect(dialog).not.toBeVisible()

    await page.getByTestId('primary-action-button').click()
    const reopenedDialog = page.getByRole('dialog', { name: 'New Transaction' })
    await expect(reopenedDialog).toBeVisible()
    await waitForDrawerAnimation(reopenedDialog)
    const note = reopenedDialog.getByLabel('Note (optional)')
    await note.fill('Keep this draft')
    const parentBounds = await reopenedDialog.boundingBox()
    if (!parentBounds) throw new Error('The transaction drawer is not positioned.')
    await reopenedDialog.getByRole('button', { name: /^Account:/ }).click()
    const accountSelector = page.getByRole('dialog', { name: 'Select account' })
    await expect(accountSelector).toBeVisible()
    await waitForDrawerAnimation(accountSelector)
    const selectorHandle = accountSelector.locator('[data-drawer-handle]')
    const selectorHandleBounds = await selectorHandle.boundingBox()
    if (!selectorHandleBounds) throw new Error('The account selector handle is not visible.')

    await page.mouse.move(
        selectorHandleBounds.x + selectorHandleBounds.width / 2,
        selectorHandleBounds.y + selectorHandleBounds.height / 2,
    )
    await page.mouse.down()
    await page.mouse.move(
        selectorHandleBounds.x + selectorHandleBounds.width / 2,
        selectorHandleBounds.y + selectorHandleBounds.height / 2 + 220,
        { steps: 10 },
    )
    await page.mouse.up()
    await expect(accountSelector).not.toBeVisible()
    await expect(reopenedDialog).toBeVisible()
    await expect(note).toHaveValue('Keep this draft')
    expect(await reopenedDialog.boundingBox()).toEqual(parentBounds)

    const handle = reopenedDialog.locator('[data-drawer-handle]')
    const handleBounds = await handle.boundingBox()
    if (!handleBounds) throw new Error('The transaction drawer handle is not visible.')

    await page.mouse.move(
        handleBounds.x + handleBounds.width / 2,
        handleBounds.y + handleBounds.height / 2,
    )
    await page.mouse.down()
    await page.mouse.move(
        handleBounds.x + handleBounds.width / 2,
        handleBounds.y + handleBounds.height / 2 + 220,
        { steps: 10 },
    )
    await page.mouse.up()
    await expect(reopenedDialog).not.toBeVisible()

    await page.goBack()
    await expect(page).toHaveURL('/dashboard')
    await page.goForward()
    await expect(page).toHaveURL('/transactions')
})

test('transaction drawer animates on mobile, respects reduced motion, and centers on desktop', async ({
    page,
}) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await mockAuthenticatedSession(page)

    const loginPage = new LoginPage(page)
    await loginPage.goto()
    await loginPage.login('test@example.com', 'Password123')
    await page.goto('/transactions')

    const transition = page.evaluate(
        () =>
            new Promise<{ duration: string; isRunning: boolean } | null>((resolve) => {
                const timeout = window.setTimeout(() => {
                    document.removeEventListener('transitionrun', onTransition, true)
                    resolve(null)
                }, 1000)
                const onTransition = (event: Event) => {
                    const target = event.target
                    const transitionEvent = event as TransitionEvent
                    if (
                        !(target instanceof HTMLElement) ||
                        !target.matches('[role="dialog"]') ||
                        transitionEvent.propertyName !== 'translate'
                    ) {
                        return
                    }

                    window.clearTimeout(timeout)
                    document.removeEventListener('transitionrun', onTransition, true)
                    resolve({
                        duration: getComputedStyle(target).transitionDuration,
                        isRunning: target
                            .getAnimations()
                            .some(
                                (animation) =>
                                    animation instanceof CSSTransition &&
                                    animation.transitionProperty === 'translate' &&
                                    animation.playState === 'running',
                            ),
                    })
                }

                document.addEventListener('transitionrun', onTransition, true)
            }),
    )

    await page.getByRole('button', { name: 'Add transaction' }).click()
    const dialog = page.getByRole('dialog', { name: 'New Transaction' })
    await expect(dialog).toBeVisible()
    expect(await transition).toEqual({ duration: '0.3s', isRunning: true })

    await dialog.getByRole('button', { name: 'Close transaction dialog' }).click()
    await expect(dialog).not.toBeVisible()
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.getByRole('button', { name: 'Add transaction' }).click()
    await expect(dialog).toBeVisible()
    expect(await dialog.evaluate((element) => getComputedStyle(element).transitionProperty)).toBe(
        'none',
    )

    await dialog.getByRole('button', { name: 'Close transaction dialog' }).click()
    await expect(dialog).not.toBeVisible()
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    await page.setViewportSize({ width: 1280, height: 800 })
    await page.getByRole('button', { name: 'Add transaction' }).click()
    await expect(dialog).toBeVisible()

    const bounds = await dialog.boundingBox()
    if (!bounds) throw new Error('The desktop transaction dialog is not positioned.')
    expect(Math.abs(bounds.x + bounds.width / 2 - 640)).toBeLessThan(2)
    expect(Math.abs(bounds.y + bounds.height / 2 - 400)).toBeLessThan(2)
})

test('nested account selection layers its backdrop and preserves the parent form', async ({
    page,
}) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await mockAuthenticatedSession(page)

    const loginPage = new LoginPage(page)
    await loginPage.goto()
    await loginPage.login('test@example.com', 'Password123')
    await page.goto('/transactions')
    await page.getByRole('button', { name: 'Add transaction' }).click()

    const parent = page.getByRole('dialog', { name: 'New Transaction' })
    await expect(parent).toBeVisible()
    await waitForDrawerAnimation(parent)
    const note = parent.getByLabel('Note (optional)')
    await note.fill('Keep this draft')
    const accountTrigger = parent.getByRole('button', { name: /^Account:/ })
    const parentElement = await parent.elementHandle()
    const parentClose = parent.getByRole('button', { name: 'Close transaction dialog' })
    const parentBounds = await parentElement?.boundingBox()
    const closeBounds = await parentClose.boundingBox()
    if (!parentElement || !parentBounds || !closeBounds) {
        throw new Error('The transaction drawer is not positioned.')
    }

    const openingTransition = observeNestedDrawerTransition(page)
    await accountTrigger.click()
    const opening = await openingTransition
    if (!opening) throw new Error('The nested drawer did not start its opening transition.')
    expect(opening.duration).toBe('0.3s')
    expect(opening.startTop).toBeGreaterThan(opening.viewportHeight * 0.8)
    expect(opening.nextTop).toBeLessThan(opening.startTop)

    const child = page.getByRole('dialog', { name: 'Select account' })
    await expect(child).toBeVisible()
    await waitForDrawerAnimation(child)
    expect(await parentElement.boundingBox()).toEqual(parentBounds)
    expect(await child.evaluate((dialog) => dialog.contains(document.activeElement))).toBe(true)

    const backdrops = page.locator('[role="presentation"][data-open]')
    await expect(backdrops).toHaveCount(2)
    const childBackdrop = backdrops.last()
    await expect(childBackdrop).toBeVisible()
    expect(
        await childBackdrop.evaluate((element) => getComputedStyle(element).backgroundColor),
    ).toContain('/ 0.35')

    const childBounds = await child.boundingBox()
    if (!childBounds) throw new Error('The nested drawer layers are not positioned.')
    const point = {
        x: closeBounds.x + closeBounds.width / 2,
        y: closeBounds.y + closeBounds.height / 2,
    }
    expect(point.y).toBeLessThan(childBounds.y)
    expect(
        await childBackdrop.evaluate(
            (element, coordinates) =>
                document.elementFromPoint(coordinates.x, coordinates.y) === element,
            point,
        ),
    ).toBe(true)

    const childTitleBounds = await child
        .getByRole('heading', { name: 'Select account' })
        .boundingBox()
    if (!childTitleBounds) throw new Error('The nested drawer title is not positioned.')
    expect(
        await child.evaluate(
            (dialog, coordinates) =>
                dialog.contains(document.elementFromPoint(coordinates.x, coordinates.y)),
            {
                x: childTitleBounds.x + childTitleBounds.width / 2,
                y: childTitleBounds.y + childTitleBounds.height / 2,
            },
        ),
    ).toBe(true)

    const closingTransition = observeNestedDrawerTransition(page)
    await page.mouse.click(point.x, point.y)
    const closing = await closingTransition
    if (!closing) throw new Error('The nested drawer did not start its closing transition.')
    expect(closing.duration).toBe('0.3s')
    expect(closing.startTop).toBeLessThan(closing.viewportHeight)
    await expect
        .poll(async () => (await child.boundingBox())?.y ?? Number.NEGATIVE_INFINITY)
        .toBeGreaterThan(closing.startTop)

    await expect(child).not.toBeVisible()
    await expect(parent).toBeVisible()
    await expect(note).toHaveValue('Keep this draft')
    await expect(accountTrigger).toBeFocused()
    expect(await parentElement.boundingBox()).toEqual(parentBounds)

    await accountTrigger.click()
    await expect(child).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(child).not.toBeVisible()
    await expect(parent).toBeVisible()
    await expect(note).toHaveValue('Keep this draft')
    await expect(accountTrigger).toBeFocused()
})

test('selects a transaction account with keyboard navigation without submitting the form', async ({
    page,
}) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await mockAuthenticatedSession(page)
    await page.route(/\/api\/v1\/accounts(?:\?.*)?$/, (route) =>
        route.fulfill({
            status: 200,
            contentType: 'application/json',
            body: JSON.stringify({
                data: [
                    {
                        id: 'account-checking',
                        name: 'Checking',
                        currentBalance: 100,
                        goal: null,
                        color: 'primary',
                        icon: 'wallet',
                        createdAt: '2026-01-01T00:00:00.000Z',
                        updatedAt: '2026-01-01T00:00:00.000Z',
                    },
                    {
                        id: 'account-savings',
                        name: 'Savings',
                        currentBalance: 250,
                        goal: null,
                        color: 'success',
                        icon: 'piggy-bank',
                        createdAt: '2026-01-01T00:00:00.000Z',
                        updatedAt: '2026-01-01T00:00:00.000Z',
                    },
                ],
            }),
        }),
    )

    const loginPage = new LoginPage(page)
    await loginPage.goto()
    await loginPage.login('test@example.com', 'Password123')
    await page.goto('/transactions')
    await page.getByRole('button', { name: 'Add transaction' }).click()

    const parent = page.getByRole('dialog', { name: 'New Transaction' })
    const accountTrigger = parent.getByRole('button', { name: /^Account:/ })
    await accountTrigger.focus()
    await page.keyboard.press('Enter')

    const child = page.getByRole('dialog', { name: 'Select account' })
    await expect(child).toBeVisible()
    const checking = child.getByRole('radio', { name: 'Checking' })
    await checking.focus()
    await page.keyboard.press('ArrowDown')

    await expect(child).toBeVisible()
    await page.keyboard.press('Enter')

    await expect(child).not.toBeVisible()
    await expect(parent.getByRole('button', { name: 'Account: Savings' })).toBeVisible()
    await expect(parent).toBeVisible()
})
