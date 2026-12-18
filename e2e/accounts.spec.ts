import { expect, test } from '@playwright/test'

import { formatCurrency } from '../src/lib/format-currency'
import { mockAuthenticatedSession } from './auth-fixtures.js'
import { chooseOption, waitForDrawerAnimation } from './form-helpers.js'
import { LoginPage } from './pages/login.page.js'

type Account = {
    id: string
    name: string
    isSystem: boolean
    currentBalance: number
    goal: number | null
    color: string
    icon: string
    createdAt: string
    updatedAt: string
}

const timestamp = '2026-01-01T00:00:00.000Z'

test('authenticated users can create an account with a balance and record an expense', async ({
    page,
}) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await mockAuthenticatedSession(page)
    await page.route(/\/api\/v1\/sections(?:\?.*)?$/, (route) =>
        route.fulfill({
            status: 200,
            contentType: 'application/json',
            body: JSON.stringify({
                data: [
                    {
                        id: 'section-other',
                        name: 'Other',
                        color: 'secondary',
                        isSystem: true,
                        createdAt: timestamp,
                        updatedAt: timestamp,
                        categories: [
                            {
                                id: 'category-uncategorized',
                                name: 'Uncategorized',
                                icon: 'coins',
                                sectionId: 'section-other',
                                isSystem: true,
                                createdAt: timestamp,
                                updatedAt: timestamp,
                            },
                        ],
                    },
                ],
                nextCursor: null,
            }),
        }),
    )

    let account: Account | null = null
    let expenseAmount = 0

    await page.route(/\/api\/v1\/accounts(?:\?.*)?$/, async (route) => {
        if (route.request().method() === 'POST') {
            const body = (await route.request().postDataJSON()) as {
                name: string
                currentBalance?: number
                goal?: number | null
                color: string
                icon: string
            }
            account = {
                id: 'account-1',
                name: body.name,
                isSystem: false,
                currentBalance: body.currentBalance ?? 0,
                goal: body.goal ?? null,
                color: body.color,
                icon: body.icon,
                createdAt: timestamp,
                updatedAt: timestamp,
            }
            return route.fulfill({
                status: 201,
                contentType: 'application/json',
                body: JSON.stringify({ data: account }),
            })
        }

        const current = account
            ? { ...account, currentBalance: account.currentBalance - expenseAmount }
            : null
        return route.fulfill({
            status: 200,
            contentType: 'application/json',
            body: JSON.stringify({ data: current ? [current] : [] }),
        })
    })

    await page.route(/\/api\/v1\/accounts\/[^/]+$/, async (route) => {
        if (route.request().method() === 'PATCH' && account) {
            const updates = (await route.request().postDataJSON()) as Partial<Account>
            account = { ...account, ...updates }
            return route.fulfill({
                status: 200,
                contentType: 'application/json',
                body: JSON.stringify({ data: account }),
            })
        }

        return route.fulfill({
            status: 200,
            contentType: 'application/json',
            body: JSON.stringify({ data: account }),
        })
    })

    await page.route(/\/api\/v1\/transactions(?:\?.*)?$/, async (route) => {
        if (route.request().method() === 'POST') {
            const body = (await route.request().postDataJSON()) as {
                type: string
                amount: number
                accountId: string
            }
            expenseAmount = body.type === 'EXPENSE' ? body.amount : 0
            return route.fulfill({
                status: 201,
                contentType: 'application/json',
                body: JSON.stringify({
                    data: {
                        id: 'transaction-1',
                        ...body,
                        date: '2026-01-01',
                        merchant: null,
                        note: null,
                        fromAccountId: null,
                        toAccountId: null,
                        categoryId: 'category-uncategorized',
                        createdAt: timestamp,
                        updatedAt: timestamp,
                    },
                }),
            })
        }

        return route.fulfill({
            status: 200,
            contentType: 'application/json',
            body: JSON.stringify({
                data: [],
                meta: { page: 1, pageSize: 20, total: 0, totalPages: 0 },
            }),
        })
    })

    const loginPage = new LoginPage(page)
    await loginPage.goto()
    await loginPage.login('test@example.com', 'Password123')

    await page.goto('/accounts')
    await expect(page.getByRole('heading', { name: 'Accounts', exact: true })).toBeVisible()
    await page.getByTestId('primary-action-button').click()
    await page.getByLabel('Account name').fill('Daily Checking')
    await page.getByLabel('Current balance').fill('1250')
    await page.getByRole('button', { name: 'Create account' }).click()

    await expect(page.getByText('Daily Checking')).toBeVisible()
    await expect(
        page
            .locator('.text-3xl.font-semibold')
            .filter({ hasText: /1,250\.00|1\s*250,00|1\s*250\.00/ }),
    ).toBeVisible()

    await page.getByRole('button', { name: 'Edit Daily Checking' }).click()
    const editAccountDialog = page.getByRole('dialog', { name: 'Edit account' })
    await editAccountDialog.getByLabel('Account name').fill('Daily Chequing')
    await editAccountDialog.getByRole('button', { name: 'Save changes' }).click()
    await expect(page.getByRole('heading', { name: 'Daily Chequing' })).toBeVisible()

    await page.goto('/transactions')
    await expect(page.getByRole('heading', { name: 'Transactions', exact: true })).toBeVisible()
    await page.getByTestId('primary-action-button').click()
    const transactionDialog = page.getByRole('dialog', { name: 'New Transaction' })
    await page.getByLabel('Amount').fill('75')
    await chooseOption(page, 'Account', 'Daily Chequing')
    await transactionDialog.getByLabel('Merchant (optional)').fill('Coffee shop')
    await transactionDialog.getByRole('button', { name: 'Save' }).click()

    await page.goto('/accounts')
    await expect(
        page
            .locator('.text-3xl.font-semibold')
            .filter({ hasText: /1,175\.00|1\s*175,00|1\s*175\.00/ }),
    ).toBeVisible()
})

test('manual balance edits use the account PATCH request', async ({ page }) => {
    await mockAuthenticatedSession(page)

    let account: Account = {
        id: 'account-manual-balance',
        name: 'Daily account',
        isSystem: false,
        currentBalance: 1250,
        goal: null,
        color: 'primary',
        icon: 'wallet',
        createdAt: timestamp,
        updatedAt: timestamp,
    }
    let latestAccount: Account = { ...account, currentBalance: 1300 }
    let patchBody: Record<string, unknown> | null = null

    await page.route(/\/api\/v1\/accounts(?:\?.*)?$/, (route) =>
        route.fulfill({
            status: 200,
            contentType: 'application/json',
            body: JSON.stringify({ data: [account] }),
        }),
    )
    await page.route('**/api/v1/accounts/**', async (route) => {
        if (route.request().method() === 'PATCH') {
            patchBody = (await route.request().postDataJSON()) as Record<string, unknown>
            account = { ...latestAccount, ...patchBody } as Account
            latestAccount = account
        }
        return route.fulfill({
            status: 200,
            contentType: 'application/json',
            body: JSON.stringify({ data: latestAccount }),
        })
    })

    const loginPage = new LoginPage(page)
    await loginPage.goto()
    await loginPage.login('test@example.com', 'Password123')
    await page.goto('/accounts')
    const accountDetailResponse = page.waitForResponse(
        (response) =>
            response.url().endsWith('/api/v1/accounts/account-manual-balance') &&
            response.request().method() === 'GET',
    )
    await page.getByRole('button', { name: 'Edit Daily account' }).click()
    await accountDetailResponse

    const dialog = page.getByRole('dialog', { name: 'Edit account' })
    await expect(dialog.getByLabel('Current balance')).toHaveValue(formatCurrency(1300))
    const balanceInput = dialog.getByLabel('Current balance')
    await balanceInput.click()
    await balanceInput.press('ControlOrMeta+A')
    await balanceInput.press('Backspace')
    await expect(balanceInput).toHaveValue('')
    await balanceInput.type('-25.75')
    await expect(balanceInput).toHaveValue('-25.75')
    await dialog.getByRole('button', { name: 'Save changes' }).click()

    await expect.poll(() => patchBody?.['currentBalance']).toBe(-25.75)
    await expect(
        page.getByRole('heading', { name: 'Daily account' }).locator('../..'),
    ).toContainText(formatCurrency(-25.75))
    expect(patchBody?.['currentBalance']).toBe(-25.75)
    expect(Object.keys(patchBody ?? {}).sort()).toEqual([
        'color',
        'currentBalance',
        'goal',
        'icon',
        'name',
    ])
})

test('updates savings goal progress after editing the account balance', async ({ page }) => {
    await mockAuthenticatedSession(page)

    let account: Account = {
        id: 'account-savings-progress',
        name: 'Savings goal account',
        isSystem: false,
        currentBalance: 250,
        goal: 1000,
        color: 'primary',
        icon: 'wallet',
        createdAt: timestamp,
        updatedAt: timestamp,
    }

    await page.route(/\/api\/v1\/accounts(?:\?.*)?$/, (route) =>
        route.fulfill({
            status: 200,
            contentType: 'application/json',
            body: JSON.stringify({ data: [account] }),
        }),
    )
    await page.route('**/api/v1/accounts/**', async (route) => {
        if (route.request().method() === 'PATCH') {
            account = {
                ...account,
                ...(await route.request().postDataJSON()),
            } as Account
        }

        return route.fulfill({
            status: 200,
            contentType: 'application/json',
            body: JSON.stringify({ data: account }),
        })
    })

    const loginPage = new LoginPage(page)
    await loginPage.goto()
    await loginPage.login('test@example.com', 'Password123')
    await page.goto('/accounts')

    const card = page.getByRole('button', { name: 'Edit Savings goal account' }).locator('..')
    const progress = card.locator('[role="progressbar"]')
    const indicator = card.locator('.progress-stripe')
    const visibleProgress = async () => {
        const [trackBox, indicatorBox] = await Promise.all([
            progress.boundingBox(),
            indicator.boundingBox(),
        ])
        if (!trackBox || !indicatorBox) return null
        const visibleWidth =
            Math.min(indicatorBox.x + indicatorBox.width, trackBox.x + trackBox.width) - trackBox.x
        return Math.round((visibleWidth / trackBox.width) * 100)
    }

    await expect(progress).toHaveAttribute('aria-valuenow', '25')
    await expect.poll(visibleProgress).toBe(25)

    await page.getByRole('button', { name: 'Edit Savings goal account' }).click()
    const dialog = page.getByRole('dialog', { name: 'Edit account' })
    const balanceInput = dialog.getByLabel('Current balance')
    await balanceInput.click()
    await balanceInput.press('ControlOrMeta+A')
    await balanceInput.fill('500')
    await dialog.getByRole('button', { name: 'Save changes' }).click()

    await expect(progress).toHaveAttribute('aria-valuenow', '50')
    await expect.poll(visibleProgress).toBe(50)

    await page.getByRole('button', { name: 'Edit Savings goal account' }).click()
    await expect(page.getByRole('dialog', { name: 'Edit account' })).toBeVisible()
})

test('keeps long account content and dialogs within responsive viewports', async ({ page }) => {
    const account: Account = {
        id: 'account-responsive',
        name: 'Primary household account for everyday expenses',
        isSystem: false,
        currentBalance: -123456789.99,
        goal: null,
        color: 'destructive',
        icon: 'wallet',
        createdAt: timestamp,
        updatedAt: timestamp,
    }

    await mockAuthenticatedSession(page)
    await page.route(/\/api\/v1\/accounts(?:\?.*)?$/, (route) =>
        route.fulfill({
            status: 200,
            contentType: 'application/json',
            body: JSON.stringify({ data: [account] }),
        }),
    )

    const loginPage = new LoginPage(page)
    await loginPage.goto()
    await loginPage.login('test@example.com', 'Password123')
    await page.goto('/accounts')

    await expect(page.getByText(account.name)).toBeVisible()
    for (const width of [320, 430, 768, 1280]) {
        await page.setViewportSize({ width, height: 800 })
        expect(
            await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
        ).toBe(true)

        if (width < 1024) {
            await expect(page.getByTestId('mobile-bottom-nav')).toBeVisible()
        } else {
            await expect(page.getByTestId('mobile-bottom-nav')).toBeHidden()
        }
    }

    await page.setViewportSize({ width: 320, height: 640 })
    await page.getByTestId('primary-action-button').click()
    const dialog = page.getByRole('dialog', { name: 'Create account' })
    await expect(dialog).toBeVisible()
    await waitForDrawerAnimation(dialog)
    const dialogBox = await dialog.boundingBox()

    expect(dialogBox).not.toBeNull()
    if (dialogBox) {
        expect(dialogBox.y).toBeGreaterThanOrEqual(0)
        expect(dialogBox.y + dialogBox.height).toBeLessThanOrEqual(640)
    }
})

test('edits the protected default account without exposing deletion or provisioning', async ({
    page,
}) => {
    const timestamp = '2026-01-01T00:00:00.000Z'
    let defaultAccount: Account = {
        id: 'account-default',
        name: 'Main account',
        isSystem: true,
        currentBalance: 1250,
        goal: null,
        color: 'primary',
        icon: 'wallet',
        createdAt: timestamp,
        updatedAt: timestamp,
    }
    const ordinaryAccount: Account = {
        id: 'account-ordinary',
        name: 'Travel account',
        isSystem: false,
        currentBalance: 500,
        goal: null,
        color: 'secondary',
        icon: 'landmark',
        createdAt: timestamp,
        updatedAt: timestamp,
    }
    let createRequestCount = 0
    let deleteRequestCount = 0
    let patchBody: Record<string, unknown> | null = null

    await mockAuthenticatedSession(page)
    await page.route(/\/api\/v1\/accounts(?:\?.*)?$/, async (route) => {
        if (route.request().method() === 'POST') {
            createRequestCount += 1
            return route.fulfill({
                status: 201,
                contentType: 'application/json',
                body: JSON.stringify({ data: ordinaryAccount }),
            })
        }
        return route.fulfill({
            status: 200,
            contentType: 'application/json',
            body: JSON.stringify({ data: [defaultAccount, ordinaryAccount] }),
        })
    })
    await page.route(/\/api\/v1\/accounts\/[^/]+$/, async (route) => {
        if (route.request().method() === 'PATCH') {
            patchBody = (await route.request().postDataJSON()) as Record<string, unknown>
            defaultAccount = { ...defaultAccount, ...patchBody } as Account
        } else if (route.request().method() === 'DELETE') {
            deleteRequestCount += 1
            return route.fulfill({
                status: 409,
                contentType: 'application/json',
                body: JSON.stringify({
                    error: { code: 'CONFLICT', message: 'The default account cannot be deleted.' },
                }),
            })
        }
        return route.fulfill({
            status: 200,
            contentType: 'application/json',
            body: JSON.stringify({ data: defaultAccount }),
        })
    })

    const loginPage = new LoginPage(page)
    await loginPage.goto()
    await loginPage.login('test@example.com', 'Password123')
    await page.goto('/accounts')

    await expect(page.getByRole('heading', { name: 'Main account' })).toBeVisible()
    await expect(page.getByText('Default')).toBeVisible()
    expect(createRequestCount).toBe(0)
    await page.getByRole('button', { name: 'Edit Main account' }).click()

    const dialog = page.getByRole('dialog', { name: 'Edit account' })
    await expect(
        dialog.getByText('This is your default account. It can be edited but cannot be deleted.'),
    ).toBeVisible()
    await expect(dialog.getByRole('button', { name: 'Delete account' })).toHaveCount(0)
    await expect(dialog.getByText(/checking the latest saved balance/i)).toHaveCount(0)
    await dialog.getByLabel('Account name').fill('Household account')
    await dialog.getByRole('button', { name: 'Save changes' }).click()

    await expect(page.getByRole('heading', { name: 'Household account' })).toBeVisible()
    await expect(page.getByText('Default')).toBeVisible()
    expect(defaultAccount.isSystem).toBe(true)
    expect(patchBody).toMatchObject({ name: 'Household account' })
    expect(patchBody).not.toHaveProperty('isSystem')
    expect(deleteRequestCount).toBe(0)
})
