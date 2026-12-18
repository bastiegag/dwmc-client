import { expect, type Route, test } from '@playwright/test'

import { mockAuthenticatedSession } from './auth-fixtures.js'
import {
    chooseIconOption,
    chooseOption,
    selectDate,
    waitForDrawerAnimation,
} from './form-helpers.js'
import { LoginPage } from './pages/login.page.js'

type Category = {
    id: string
    name: string
    icon: string
    sectionId: string
    isSystem: boolean
    createdAt: string
    updatedAt: string
}

type Section = {
    id: string
    name: string
    color: string
    isSystem: boolean
    categories: Category[]
    createdAt: string
    updatedAt: string
}

type Budget = {
    id: string
    categoryId: string
    budgetSectionId: string
    month: string
    amount: number
    createdAt: string
    updatedAt: string
}

type BudgetSection = {
    id: string
    userProfileId: string
    name: string
    month: string
    createdAt: string
    updatedAt: string
}

type Transaction = {
    id: string
    type: 'EXPENSE'
    amount: number
    date: string
    merchant: string | null
    note: string | null
    accountId: string
    fromAccountId: null
    toAccountId: null
    categoryId: string
    createdAt: string
    updatedAt: string
}

const timestamp = '2026-06-01T00:00:00.000Z'
const budgetMonth = '2026-06'

const createBudget = (
    id: string,
    categoryId: string,
    amount: number,
    budgetSectionId: string,
): Budget => ({
    id,
    categoryId,
    budgetSectionId,
    month: budgetMonth,
    amount,
    createdAt: timestamp,
    updatedAt: timestamp,
})

const createTransaction = (
    id: string,
    categoryId: string,
    overrides: Partial<Transaction> = {},
): Transaction => ({
    id,
    type: 'EXPENSE',
    amount: 25,
    date: '2026-06-15',
    merchant: 'Market purchase',
    note: null,
    accountId: 'checking',
    fromAccountId: null,
    toAccountId: null,
    categoryId,
    createdAt: timestamp,
    updatedAt: timestamp,
    ...overrides,
})

const monthOf = (date: string) => date.slice(0, 7)

const setupBudgetApi = async (page: Parameters<typeof mockAuthenticatedSession>[0]) => {
    const section: Section = {
        id: 'section-food',
        name: 'Food',
        color: 'success',
        isSystem: false,
        categories: [],
        createdAt: timestamp,
        updatedAt: timestamp,
    }
    const sections = [section]
    const budgetSections: BudgetSection[] = []
    const budgets: Budget[] = []
    const transactions: Transaction[] = []
    let nextTransactionId = 1

    const fulfill = (route: Route, data: unknown, status = 200) =>
        route.fulfill({
            status,
            contentType: 'application/json',
            body: JSON.stringify({ data }),
        })

    await page.route(/\/api\/v1\/sections(?:\?.*)?$/, async (route) => {
        const method = route.request().method()
        if (method === 'GET') {
            return fulfill(route, sections, 200).then(() => undefined)
        }
        if (method === 'POST') {
            const body = (await route.request().postDataJSON()) as {
                name: string
                color: string
            }
            section.name = body.name
            section.color = body.color
            return fulfill(route, section, 201).then(() => undefined)
        }
        return fulfill(route, section)
    })

    await page.route(/\/api\/v1\/budget-sections(?:\?.*)?$/, async (route) => {
        const method = route.request().method()
        if (method === 'GET') {
            const url = new URL(route.request().url())
            const month = url.searchParams.get('month')
            const data = budgetSections.filter((item) => !month || item.month === month)
            return route.fulfill({
                status: 200,
                contentType: 'application/json',
                body: JSON.stringify({ data, nextCursor: null }),
            })
        }
        if (method === 'POST') {
            const body = (await route.request().postDataJSON()) as {
                name: string
                month: string
            }
            if (
                budgetSections.some(
                    (item) =>
                        item.month === body.month &&
                        item.name.toLowerCase() === body.name.toLowerCase(),
                )
            ) {
                return route.fulfill({
                    status: 409,
                    contentType: 'application/json',
                    body: JSON.stringify({
                        error: { message: 'A budget section with this name already exists.' },
                    }),
                })
            }
            const created: BudgetSection = {
                id: `budget-section-${budgetSections.length + 1}`,
                userProfileId: 'user-profile',
                name: body.name,
                month: body.month,
                createdAt: timestamp,
                updatedAt: timestamp,
            }
            budgetSections.push(created)
            return fulfill(route, created, 201).then(() => undefined)
        }
        return route.fulfill({ status: 405 })
    })

    await page.route(/\/api\/v1\/budget-sections\/[^/]+$/, async (route) => {
        const id = route.request().url().split('/').pop() as string
        const sectionIndex = budgetSections.findIndex((item) => item.id === id)
        if (sectionIndex < 0) return route.fulfill({ status: 404 })

        if (route.request().method() === 'PATCH') {
            const body = (await route.request().postDataJSON()) as { name: string }
            budgetSections[sectionIndex] = {
                ...budgetSections[sectionIndex],
                name: body.name,
                updatedAt: timestamp,
            }
            return fulfill(route, budgetSections[sectionIndex]).then(() => undefined)
        }
        if (route.request().method() === 'DELETE') {
            if (budgets.some((budget) => budget.budgetSectionId === id)) {
                return route.fulfill({
                    status: 409,
                    contentType: 'application/json',
                    body: JSON.stringify({
                        error: { message: 'This section still contains budgets.' },
                    }),
                })
            }
            budgetSections.splice(sectionIndex, 1)
            return route.fulfill({ status: 204 })
        }
        return route.fulfill({ status: 405 })
    })

    await page.route(/\/api\/v1\/categories(?:\?.*)?$/, async (route) => {
        if (route.request().method() === 'POST') {
            const body = (await route.request().postDataJSON()) as {
                name: string
                icon: string
                sectionId: string
            }
            const category: Category = {
                id: 'category-groceries',
                name: body.name,
                icon: body.icon,
                sectionId: body.sectionId,
                isSystem: false,
                createdAt: timestamp,
                updatedAt: timestamp,
            }
            section.categories = [category]
            return fulfill(route, category, 201).then(() => undefined)
        }
        return fulfill(route, section.categories).then(() => undefined)
    })

    await page.route(/\/api\/v1\/accounts(?:\?.*)?$/, (route) =>
        fulfill(route, [
            {
                id: 'checking',
                name: 'Checking',
                currentBalance: 1000,
                goal: null,
                color: 'primary',
                icon: 'wallet',
                createdAt: timestamp,
                updatedAt: timestamp,
            },
        ]).then(() => undefined),
    )

    await page.route(/\/api\/v1\/budgets(?:\?.*)?$/, async (route) => {
        if (route.request().method() === 'POST') {
            const body = (await route.request().postDataJSON()) as {
                categoryId: string
                budgetSectionId: string
                month: string
                amount: number
            }
            const budget = createBudget(
                'budget-groceries',
                body.categoryId,
                body.amount,
                body.budgetSectionId,
            )
            budgets.push({ ...budget, month: body.month })
            return fulfill(
                route,
                buildBudgetResponse(budget, sections, budgetSections, transactions),
                201,
            ).then(() => undefined)
        }

        const url = new URL(route.request().url())
        const month = url.searchParams.get('month')
        const data = budgets
            .filter((budget) => !month || budget.month === month)
            .map((budget) => buildBudgetResponse(budget, sections, budgetSections, transactions))
        return fulfill(route, data).then(() => undefined)
    })

    await page.route(/\/api\/v1\/budgets\/[^/]+$/, async (route) => {
        const id = route.request().url().split('/').pop() as string
        const budget = budgets.find((item) => item.id === id)
        if (!budget) return route.fulfill({ status: 404 })

        if (route.request().method() === 'PATCH') {
            Object.assign(budget, await route.request().postDataJSON(), {
                updatedAt: timestamp,
            })
        } else if (route.request().method() === 'DELETE') {
            budgets.splice(budgets.indexOf(budget), 1)
            return route.fulfill({ status: 204 })
        }

        return fulfill(
            route,
            buildBudgetResponse(budget, sections, budgetSections, transactions),
        ).then(() => undefined)
    })

    await page.route(/\/api\/v1\/transactions(?:\?.*)?$/, async (route) => {
        if (route.request().method() === 'POST') {
            const body = (await route.request().postDataJSON()) as {
                type: 'EXPENSE'
                amount: number
                date: string
                accountId: string
                categoryId: string
                merchant?: string | null
                note?: string | null
            }
            const transaction = createTransaction(
                `transaction-${nextTransactionId++}`,
                body.categoryId,
                {
                    amount: body.amount,
                    date: body.date,
                    accountId: body.accountId,
                    merchant: body.merchant ?? null,
                    note: body.note ?? null,
                },
            )
            transactions.push(transaction)
            return fulfill(route, transaction, 201).then(() => undefined)
        }

        const url = new URL(route.request().url())
        const month = url.searchParams.get('month')
        const data = transactions.filter(
            (transaction) => !month || monthOf(transaction.date) === month,
        )
        return route.fulfill({
            status: 200,
            contentType: 'application/json',
            body: JSON.stringify({
                data,
                meta: {
                    page: 1,
                    pageSize: 25,
                    total: data.length,
                    totalPages: data.length ? 1 : 0,
                },
            }),
        })
    })

    await page.route(/\/api\/v1\/transactions\/[^/]+$/, async (route) => {
        const id = route.request().url().split('/').pop() as string
        const transaction = transactions.find((item) => item.id === id)
        if (!transaction) return route.fulfill({ status: 404 })

        if (route.request().method() === 'PATCH') {
            Object.assign(transaction, await route.request().postDataJSON(), {
                updatedAt: timestamp,
            })
        } else if (route.request().method() === 'DELETE') {
            transactions.splice(transactions.indexOf(transaction), 1)
            return route.fulfill({ status: 204 })
        }

        return fulfill(route, transaction).then(() => undefined)
    })

    return { sections, budgetSections, budgets, transactions }
}

const buildBudgetResponse = (
    budget: Budget,
    sections: Section[],
    budgetSections: BudgetSection[],
    transactions: Transaction[],
) => {
    const category = sections
        .flatMap((section) => section.categories)
        .find((item) => item.id === budget.categoryId)
    const qualifyingTransactions = transactions.filter(
        (transaction) =>
            transaction.type === 'EXPENSE' &&
            transaction.categoryId === budget.categoryId &&
            monthOf(transaction.date) === budget.month,
    )
    const spent = qualifyingTransactions.reduce(
        (total, transaction) => total + transaction.amount,
        0,
    )
    const progress = budget.amount === 0 ? (spent === 0 ? 0 : 100) : (spent / budget.amount) * 100

    return {
        ...budget,
        budgetSection: {
            id: budget.budgetSectionId,
            name:
                budgetSections.find((section) => section.id === budget.budgetSectionId)?.name ??
                'Unknown section',
            month: budget.month,
        },
        spent,
        remaining: budget.amount - spent,
        progress,
        isOverBudget: spent > budget.amount,
        transactionCount: qualifyingTransactions.length,
        category: {
            ...category,
            section: sections.find((section) => section.id === category?.sectionId),
        },
    }
}

const login = async (page: Parameters<typeof mockAuthenticatedSession>[0]) => {
    const loginPage = new LoginPage(page)
    await loginPage.goto()
    await loginPage.login('test@example.com', 'Password123')
    await page.waitForURL(/\/dashboard/)
}

const budgetSection = (page: Parameters<typeof mockAuthenticatedSession>[0]) =>
    page.getByRole('region', { name: 'Food' })
const budgetRemainingSummary = (page: Parameters<typeof mockAuthenticatedSession>[0]) =>
    page.getByRole('region', { name: 'Budget remaining' })

test('supports direct budget routes, refresh, browser history, and selected-month preservation', async ({
    page,
}) => {
    await mockAuthenticatedSession(page)
    await setupBudgetApi(page)
    await login(page)

    await page.goto('/budgets/remaining?month=2026-06')
    const navigation = page.getByRole('navigation', { name: 'Budget views' })
    const remainingLink = navigation.getByRole('link', { name: 'Remaining' })
    const planLink = navigation.getByRole('link', { name: 'Plan' })
    const appBudgetsLink = page.getByRole('link', { name: 'Budgets', exact: true })
    await expect(appBudgetsLink).toHaveAttribute('aria-current', 'page')
    await expect(remainingLink).toHaveAttribute('aria-current', 'page')
    await expect(page.getByText('Juin 2026', { exact: true })).toBeVisible()

    await page.reload()
    await expect(remainingLink).toHaveAttribute('aria-current', 'page')
    await expect(page).toHaveURL(/\/budgets\/remaining\?month=2026-06$/)

    await planLink.click()
    await expect(appBudgetsLink).toHaveAttribute('aria-current', 'page')
    await expect(planLink).toHaveAttribute('aria-current', 'page')
    await expect(page).toHaveURL(/\/budgets\?month=2026-06$/)
    await remainingLink.click()
    await expect(remainingLink).toHaveAttribute('aria-current', 'page')

    await page.goBack()
    await expect(planLink).toHaveAttribute('aria-current', 'page')
    await expect(page).toHaveURL(/\/budgets\?month=2026-06$/)
    await page.goForward()
    await expect(remainingLink).toHaveAttribute('aria-current', 'page')
    await expect(page).toHaveURL(/\/budgets\/remaining\?month=2026-06$/)
})

test('opens read-only remaining category dialogs at mobile and desktop sizes', async ({ page }) => {
    await mockAuthenticatedSession(page)
    const { sections, budgetSections, budgets, transactions } = await setupBudgetApi(page)
    budgetSections.push({
        id: 'budget-section-food',
        userProfileId: 'user-profile',
        name: 'Food',
        month: budgetMonth,
        createdAt: timestamp,
        updatedAt: timestamp,
    })

    const category: Category = {
        id: 'category-groceries',
        name: 'Groceries',
        icon: 'shopping-cart',
        sectionId: sections[0].id,
        isSystem: false,
        createdAt: timestamp,
        updatedAt: timestamp,
    }
    sections[0].categories.push(category)
    budgets.push(createBudget('budget-groceries', category.id, 50, 'budget-section-food'))
    transactions.push(createTransaction('transaction-groceries', category.id, { amount: 15 }))
    await login(page)
    await page.goto('/budgets?month=2026-06')

    await page.setViewportSize({ width: 390, height: 844 })
    await expect(page.getByTestId('primary-action-button')).toHaveCount(0)
    await page.getByRole('link', { name: 'Remaining' }).click()
    await expect(page.getByTestId('primary-action-button')).toHaveCount(0)
    await expect(page.getByRole('button', { name: /Add category to .* budget/ })).toHaveCount(0)

    for (const viewport of [
        { width: 390, height: 844 },
        { width: 1280, height: 800 },
    ]) {
        await page.setViewportSize(viewport)
        await expect(page.getByRole('button', { name: 'Add budget' })).toHaveCount(0)
        const row = budgetSection(page).getByRole('button', { name: /Groceries/ })
        await expect(row).toBeVisible()
        await row.click()

        const detailsDialog = page.getByRole('dialog', { name: 'Groceries budget details' })
        await expect(detailsDialog).toContainText('Food · 2026-06')
        await expect(detailsDialog).toContainText('Planned')
        await expect(detailsDialog).toContainText('Spent')
        await expect(detailsDialog).toContainText('Remaining')
        await expect(detailsDialog).toContainText('1 transaction')
        await expect(detailsDialog).toContainText('15,00')
        await expect(detailsDialog.getByRole('button', { name: 'Edit budget' })).toHaveCount(0)
        await expect(detailsDialog.getByRole('button', { name: 'View transactions' })).toHaveCount(
            0,
        )

        const box = await detailsDialog.boundingBox()
        expect(box).not.toBeNull()
        if (box) {
            expect(Math.abs(box.x + box.width / 2 - viewport.width / 2)).toBeLessThan(2)
            expect(Math.abs(box.y + box.height / 2 - viewport.height / 2)).toBeLessThan(2)
        }

        await page.keyboard.press('Escape')
        await expect(detailsDialog).not.toBeVisible()
        await expect(row).toBeFocused()
    }

    await page.getByRole('link', { name: 'Plan' }).click()
    await expect(page.getByRole('button', { name: 'Add section' })).toBeVisible()
    await page.getByRole('link', { name: 'Remaining' }).click()
    await expect(page.getByRole('button', { name: 'Add section' })).toHaveCount(0)
    await expectBudgetValues(page, 15, 35)
})

test('renders complete browser-visible rings for over-budget categories', async ({ page }) => {
    await mockAuthenticatedSession(page)
    const { sections, budgetSections, budgets, transactions } = await setupBudgetApi(page)
    budgetSections.push({
        id: 'budget-section-food',
        userProfileId: 'user-profile',
        name: 'Food',
        month: budgetMonth,
        createdAt: timestamp,
        updatedAt: timestamp,
    })
    const category: Category = {
        id: 'category-groceries',
        name: 'Groceries',
        icon: 'shopping-cart',
        sectionId: sections[0].id,
        isSystem: false,
        createdAt: timestamp,
        updatedAt: timestamp,
    }
    sections[0].categories.push(category)
    budgets.push(createBudget('budget-groceries', category.id, 100, 'budget-section-food'))
    transactions.push(createTransaction('transaction-groceries', category.id, { amount: 150 }))

    await login(page)
    await page.goto('/budgets/remaining?month=2026-06')

    const progress = page.getByRole('progressbar', { name: 'Groceries budget usage' })
    await expect(progress).toHaveAttribute('aria-valuenow', '100')
    await expect(progress).toHaveAttribute(
        'aria-valuetext',
        /150% used\. Over budget by .*50,00.*\. The visual ring is capped at 100%\./,
    )
    await expect(progress).toHaveCSS('width', '72px')
    await expect(progress).toHaveCSS('height', '72px')
    const ringBounds = await progress.boundingBox()
    if (ringBounds === null)
        throw new Error('Budget ring is not visible for screenshot comparison.')
    // Locator screenshot bounds expand fractional edges; compare a fixed 72px CSS-pixel crop.
    await expect(page).toHaveScreenshot('budget-over-budget-ring.png', {
        clip: {
            x: Math.ceil(ringBounds.x),
            y: Math.floor(ringBounds.y),
            width: 72,
            height: 72,
        },
    })
})

const expectBudgetValues = async (
    page: Parameters<typeof mockAuthenticatedSession>[0],
    spent: number,
    remaining: number,
) => {
    const remainingLink = page.getByRole('link', { name: 'Remaining' })
    await remainingLink.click()
    await expect(remainingLink).toHaveAttribute('aria-current', 'page')
    const summary = budgetRemainingSummary(page)
    await expect(summary.getByText('Total spent').locator('..')).toContainText(String(spent))
    await expect(summary.getByText('Total remaining').locator('..')).toContainText(
        String(remaining),
    )
}

test('keeps a selected-month Budget synchronized with expense create, month move, and deletion', async ({
    page,
}) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await mockAuthenticatedSession(page)
    await setupBudgetApi(page)
    await login(page)

    await page.goto('/categories?month=2026-06')
    await page.getByRole('heading', { name: 'Categories' }).waitFor()
    await page.getByRole('button', { name: 'Add category to Food' }).click()
    await page.getByLabel('Category name').fill('Groceries')
    await chooseOption(page, 'Section', 'Food')
    await page.getByRole('button', { name: 'Create category' }).click()
    await expect(page.getByText('Groceries')).toBeVisible()

    await page.goto('/budgets?month=2026-06')
    await page.getByRole('heading', { name: 'Budgets', exact: true }).waitFor()
    await page.getByRole('button', { name: 'Add section' }).click()
    await page.getByLabel('Section name').fill('Food')
    await page.getByRole('button', { name: 'Create section' }).click()
    await page.getByRole('region', { name: 'Food' }).waitFor()
    await page.getByRole('button', { name: 'Add category to Food budget' }).click()
    await chooseOption(page, 'Category', 'Groceries')
    await expect(
        page.getByRole('dialog', { name: 'New Budget — Food' }),
    ).toHaveAccessibleDescription('Set a monthly spending target for a category.')
    await expect(page.getByText('Budget month')).toHaveCount(0)
    await page.locator('#budget-amount').fill('100')
    await page.getByRole('button', { name: 'Create budget' }).click()
    await expectBudgetValues(page, 0, 100)

    await page.goto('/transactions/list?month=2026-06')
    await page.getByRole('heading', { name: 'Transactions', exact: true }).waitFor()
    await page.getByTestId('primary-action-button').click()
    const firstTransactionDialog = page.getByRole('dialog', { name: 'New Transaction' })
    await firstTransactionDialog.getByLabel('Amount').fill('100')
    await selectDate(page, firstTransactionDialog, '2026-06-15')
    await chooseOption(page, 'Account', 'Checking')
    await chooseOption(page, 'Category', 'Groceries')
    await firstTransactionDialog.getByLabel('Merchant (optional)').fill('June groceries')
    await firstTransactionDialog.getByRole('button', { name: 'Save' }).click()
    await expect(page.getByText('June groceries')).toBeVisible()

    await page.goto('/budgets?month=2026-06')
    await expectBudgetValues(page, 100, 0)
    const exhaustedProgress = budgetSection(page).getByRole('progressbar', {
        name: 'Groceries budget usage',
    })
    await expect(exhaustedProgress).toHaveAttribute('aria-valuenow', '100')
    const exhaustedRing = exhaustedProgress.locator('svg').first().locator('circle').nth(1)
    await expect(exhaustedRing).not.toHaveAttribute('stroke-dasharray')
    await expect(exhaustedRing).not.toHaveAttribute('stroke-dashoffset')
    await expect(page.getByRole('progressbar', { name: 'Overall budget usage' })).toHaveAttribute(
        'aria-valuenow',
        '100',
    )

    await page.goto('/transactions/list?month=2026-06')
    await expect(page.getByText('June groceries')).toBeVisible()
    const juneTransaction = page.getByText('June groceries').locator('xpath=ancestor::li[1]')
    await juneTransaction.getByRole('button', { name: /June groceries/ }).click()
    const editDialog = page.getByRole('dialog', { name: 'Edit transaction' })
    await selectDate(page, editDialog, '2026-07-01')
    await editDialog.getByRole('button', { name: 'Save' }).click()
    await expect(page.getByText('June groceries')).not.toBeVisible()

    await page.goto('/budgets?month=2026-06')
    await expectBudgetValues(page, 0, 100)

    await page.goto('/transactions/list?month=2026-06')
    await page.getByTestId('primary-action-button').click()
    const secondTransactionDialog = page.getByRole('dialog', { name: 'New Transaction' })
    await secondTransactionDialog.getByLabel('Amount').fill('10')
    await selectDate(page, secondTransactionDialog, '2026-06-20')
    await chooseOption(page, 'Account', 'Checking')
    await chooseOption(page, 'Category', 'Groceries')
    await secondTransactionDialog.getByLabel('Merchant (optional)').fill('Deleted groceries')
    await secondTransactionDialog.getByRole('button', { name: 'Save' }).click()
    await expect(page.getByText('Deleted groceries')).toBeVisible()

    await page.goto('/budgets?month=2026-06')
    await expectBudgetValues(page, 10, 90)

    await page.goto('/transactions/list?month=2026-06')
    const deletedTransaction = page.getByText('Deleted groceries').locator('xpath=ancestor::li[1]')
    await deletedTransaction.getByRole('button', { name: /Deleted groceries/ }).click()
    await page
        .getByRole('dialog', { name: 'Edit transaction' })
        .getByRole('button', { name: 'Delete transaction' })
        .click()
    await page.getByRole('alertdialog').getByRole('button', { name: 'Delete transaction' }).click()
    await expect(page.getByText('Deleted groceries')).not.toBeVisible()

    await page.goto('/budgets?month=2026-06')
    await expectBudgetValues(page, 0, 100)

    await page.getByRole('link', { name: 'Plan' }).click()
    await page
        .getByRole('region', { name: 'Food' })
        .getByRole('button', { name: /Groceries/ })
        .click()
    const editBudgetDialog = page.getByRole('dialog', { name: /^Groceries — / })
    await editBudgetDialog.getByLabel('Amount').fill('200')
    await editBudgetDialog.getByRole('button', { name: 'Save changes' }).click()
    await expectBudgetValues(page, 0, 200)
})

test('keeps long-name, high-value budgets and dialogs usable at responsive viewports', async ({
    page,
}) => {
    const categoryName = 'Household essentials and recurring home maintenance expenses'
    const amount = 9_999_999_999.99
    const formattedAmount = new Intl.NumberFormat('fr-CA', {
        style: 'currency',
        currency: 'CAD',
        maximumFractionDigits: 2,
    }).format(amount)

    await page.setViewportSize({ width: 390, height: 844 })
    await mockAuthenticatedSession(page)
    await setupBudgetApi(page)
    await login(page)

    await page.goto('/categories?month=2026-06')
    await page.getByRole('heading', { name: 'Categories' }).waitFor()
    await page.getByRole('button', { name: 'Add category to Food' }).click()
    await page.getByLabel('Category name').fill(categoryName)
    await chooseIconOption(page, 'Icon', 'Shopping bag')
    await chooseOption(page, 'Section', 'Food')
    await page.getByRole('button', { name: 'Create category' }).click()
    await expect(page.getByText(categoryName)).toBeVisible()

    await page.goto('/budgets?month=2026-06')
    await page.getByRole('heading', { name: 'Budgets', exact: true }).waitFor()
    await page.setViewportSize({ width: 320, height: 400 })
    await page.getByRole('button', { name: 'Add section' }).click()
    await page.getByLabel('Section name').fill('Food')
    await page.getByRole('button', { name: 'Create section' }).click()
    await page.getByRole('region', { name: 'Food' }).waitFor()
    await page.getByRole('button', { name: 'Add category to Food budget' }).click()

    const createDialog = page.getByRole('dialog', { name: 'New Budget — Food' })
    await expect(createDialog).toBeVisible()
    await waitForDrawerAnimation(createDialog)
    await chooseOption(page, 'Category', categoryName)
    await expect(createDialog).toHaveAccessibleDescription(
        'Set a monthly spending target for a category.',
    )
    await expect(createDialog.getByText('Budget month')).toHaveCount(0)
    await page.locator('#budget-amount').fill(String(amount))

    const createDialogBox = await createDialog.boundingBox()
    const createDialogScrolls = await createDialog.evaluate(
        (element) => element.scrollHeight > element.clientHeight,
    )
    expect(createDialogBox).not.toBeNull()
    if (createDialogBox) {
        expect(createDialogBox.y).toBeGreaterThanOrEqual(0)
        expect(createDialogBox.y + createDialogBox.height).toBeLessThanOrEqual(400)
    }
    if (createDialogScrolls) {
        await createDialog.getByRole('button', { name: 'Create budget' }).scrollIntoViewIfNeeded()
    }

    const createButton = createDialog.getByRole('button', { name: 'Create budget' })
    await createButton.scrollIntoViewIfNeeded()
    await expect(createButton).toBeVisible()
    await createButton.click()

    const remainingLink = page.getByRole('link', { name: 'Remaining' })
    await remainingLink.click()
    await expect(remainingLink).toHaveAttribute('aria-current', 'page')
    const card = budgetSection(page)
    await expect(card).toBeVisible()
    await expect(
        card.getByRole('progressbar', { name: `${categoryName} budget usage` }),
    ).toBeVisible()

    for (const viewport of [
        { width: 320, height: 800 },
        { width: 390, height: 844 },
        { width: 430, height: 800 },
        { width: 768, height: 800 },
        { width: 1280, height: 800 },
    ]) {
        await page.setViewportSize(viewport)

        expect(
            await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
        ).toBe(true)
        const categoryHeading = card.getByText(categoryName, { exact: true })
        await expect(categoryHeading).toBeVisible()
        expect(
            await categoryHeading.evaluate((element) => element.scrollWidth <= element.clientWidth),
        ).toBe(true)

        const categoryRow = card.getByRole('button', { name: new RegExp(categoryName) })
        const plannedAmount = categoryRow.getByText(formattedAmount, { exact: true })
        await expect(plannedAmount).toBeVisible()
        expect(
            await plannedAmount.evaluate((element) => element.scrollWidth <= element.clientWidth),
        ).toBe(true)
        const progress = card.getByRole('progressbar', {
            name: `${categoryName} budget usage`,
        })
        await expect(progress).toBeVisible()
        await expect(progress).toHaveAttribute('aria-valuetext', '0% used')

        await expect(categoryRow).toBeEnabled()
        await expect(card.getByRole('button', { name: `Delete ${categoryName}` })).toHaveCount(0)

        if (viewport.width < 1024) {
            await expect(page.getByTestId('mobile-bottom-nav')).toBeVisible()
        } else {
            await expect(page.getByTestId('mobile-bottom-nav')).toBeHidden()
        }
    }

    await page.setViewportSize({ width: 320, height: 400 })
    await page.getByRole('link', { name: 'Plan' }).click()
    await page
        .getByRole('region', { name: 'Food' })
        .getByRole('button', { name: new RegExp(categoryName) })
        .click()

    const editDialog = page.getByRole('dialog', { name: new RegExp(`^${categoryName} — `) })
    await expect(editDialog).toBeVisible()
    await waitForDrawerAnimation(editDialog)
    await expect(editDialog.getByLabel('Amount')).toBeVisible()
    await expect(editDialog).toHaveAccessibleDescription(
        'Set a monthly spending target for a category.',
    )
    await expect(editDialog.getByText('Budget month')).toHaveCount(0)
    await expect(editDialog.getByRole('button', { name: 'Delete budget' })).toBeVisible()

    const editDialogBox = await editDialog.boundingBox()
    const editDialogScrolls = await editDialog.evaluate(
        (element) => element.scrollHeight > element.clientHeight,
    )
    expect(editDialogBox).not.toBeNull()
    if (editDialogBox) {
        expect(editDialogBox.y).toBeGreaterThanOrEqual(0)
        expect(editDialogBox.y + editDialogBox.height).toBeLessThanOrEqual(400)
    }
    expect(editDialogScrolls).toBe(true)
    await editDialog.getByRole('button', { name: 'Save changes' }).scrollIntoViewIfNeeded()
    await expect(editDialog.getByRole('button', { name: 'Save changes' })).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(editDialog).not.toBeVisible()
    await remainingLink.click()
    await expect(remainingLink).toHaveAttribute('aria-current', 'page')

    await page.setViewportSize({ width: 320, height: 800 })
    await page.locator('html').evaluate((element) => element.classList.add('dark'))
    await expect(page.locator('html')).toHaveClass(/dark/)

    const finalCategoryRow = card.getByRole('button', { name: new RegExp(categoryName) })
    await expect(finalCategoryRow).toBeVisible()
    await expect(finalCategoryRow.getByText(formattedAmount, { exact: true })).toBeVisible()
    await expect(
        card.getByRole('progressbar', { name: `${categoryName} budget usage` }),
    ).toBeVisible()
    await expect(page.getByTestId('mobile-bottom-nav')).toBeVisible()
    await expect(page.getByTestId('primary-action-button')).toHaveCount(0)
    await page.evaluate(async () => {
        await document.fonts.ready
    })
    await page.waitForFunction(async (name) => {
        const main = document.querySelector('#main-content')
        const scrollingElement = document.scrollingElement
        const categoryRow = [...document.querySelectorAll('button')].find((button) =>
            button.textContent?.includes(name),
        )
        if (!main || !scrollingElement || !categoryRow) return false

        const measureLayout = () => ({
            documentHeight: scrollingElement.scrollHeight,
            mainHeight: main.getBoundingClientRect().height,
            rowTop: categoryRow.getBoundingClientRect().top,
            rowHeight: categoryRow.getBoundingClientRect().height,
        })
        const first = measureLayout()
        await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()))
        const second = measureLayout()
        await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()))
        const third = measureLayout()

        return (
            first.documentHeight === second.documentHeight &&
            second.documentHeight === third.documentHeight &&
            first.mainHeight === second.mainHeight &&
            second.mainHeight === third.mainHeight &&
            first.rowTop === second.rowTop &&
            second.rowTop === third.rowTop &&
            first.rowHeight === second.rowHeight &&
            second.rowHeight === third.rowHeight
        )
    }, categoryName)

    const maximumScrollTop = await page.evaluate(() => {
        const scrollingElement = document.scrollingElement
        return scrollingElement
            ? Math.max(0, scrollingElement.scrollHeight - window.innerHeight)
            : 0
    })
    await page.evaluate((top) => window.scrollTo(0, top), maximumScrollTop)
    await expect
        .poll(() =>
            page.evaluate(() => {
                const scrollingElement = document.scrollingElement
                return scrollingElement
                    ? {
                          scrollTop: scrollingElement.scrollTop,
                          maximumScrollTop: Math.max(
                              0,
                              scrollingElement.scrollHeight - window.innerHeight,
                          ),
                      }
                    : null
            }),
        )
        .toEqual({
            scrollTop: maximumScrollTop,
            maximumScrollTop,
        })

    expect(
        await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
    ).toBe(true)

    const viewportHeight = await page.evaluate(() => window.innerHeight)
    const mainPaddingBottom = await page
        .locator('#main-content')
        .evaluate((element) => Number.parseFloat(getComputedStyle(element).paddingBottom))
    const navigationBox = await page.getByTestId('mobile-bottom-nav').boundingBox()
    const editBox = await finalCategoryRow.boundingBox()
    expect(navigationBox).not.toBeNull()
    expect(editBox).not.toBeNull()
    if (navigationBox && editBox) {
        const layout = {
            viewportHeight,
            maximumScrollTop,
            mainPaddingBottom,
            categoryRow: editBox,
            bottomNavigation: navigationBox,
        }
        expect(mainPaddingBottom).toBeGreaterThanOrEqual(navigationBox.height + 24)
        expect(editBox.y).toBeGreaterThanOrEqual(0)
        expect(editBox.y + editBox.height).toBeLessThanOrEqual(viewportHeight)
        expect(
            editBox.y + editBox.height <= navigationBox.y ||
                editBox.y >= navigationBox.y + navigationBox.height,
            `Budget category control overlaps fixed navigation: ${JSON.stringify(layout)}`,
        ).toBe(true)
    }

    await finalCategoryRow.click()
    const detailsDialog = page.getByRole('dialog', {
        name: `${categoryName} budget details`,
    })
    await expect(detailsDialog).toBeVisible()
    await expect(detailsDialog).toContainText(formattedAmount)
})
