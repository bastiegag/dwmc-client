import { expect, type Page, test } from '@playwright/test'

import { mockAuthenticatedSession } from './auth-fixtures.js'
import { chooseIconOption, chooseOption } from './form-helpers.js'
import { LoginPage } from './pages/login.page.js'

const selectSection = async (page: Page, name: string) => {
    await chooseOption(page, 'Section', name)
}

test('authenticated users can manage Sections and Categories', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await mockAuthenticatedSession(page)

    let section = {
        id: 'section-1',
        name: 'Food',
        color: 'success',
        isSystem: false,
        categories: [],
        createdAt: '2026-01-01T00:00:00.000Z',
        updatedAt: '2026-01-01T00:00:00.000Z',
    }
    let category = {
        id: 'category-1',
        name: 'Groceries',
        icon: 'shopping-cart',
        sectionId: section.id,
        isSystem: false,
        createdAt: '2026-01-01T00:00:00.000Z',
        updatedAt: '2026-01-01T00:00:00.000Z',
    }
    let sectionExists = true
    let categoryExists = false

    await page.route(/\/api\/v1\/sections(?:\?.*)?$/, async (route) => {
        if (route.request().method() === 'GET') {
            return route.fulfill({
                status: 200,
                contentType: 'application/json',
                body: JSON.stringify({
                    data: sectionExists
                        ? [{ ...section, categories: categoryExists ? [category] : [] }]
                        : [],
                    nextCursor: null,
                }),
            })
        }

        if (route.request().method() === 'POST') {
            const body = (await route.request().postDataJSON()) as { name: string; color: string }
            section = { ...section, name: body.name, color: body.color }
            sectionExists = true
            return route.fulfill({
                status: 201,
                contentType: 'application/json',
                body: JSON.stringify({ data: section }),
            })
        }

        if (route.request().method() === 'PATCH') {
            const body = (await route.request().postDataJSON()) as Partial<typeof section>
            section = { ...section, ...body }
            return route.fulfill({
                status: 200,
                contentType: 'application/json',
                body: JSON.stringify({ data: section }),
            })
        }

        return route.fulfill({ status: 405 })
    })

    await page.route(/\/api\/v1\/sections\/[^/]+$/, async (route) => {
        sectionExists = false
        return route.fulfill({ status: 204 })
    })

    await page.route(/\/api\/v1\/categories(?:\?.*)?$/, async (route) => {
        if (route.request().method() === 'POST') {
            const body = (await route.request().postDataJSON()) as Partial<typeof category>
            category = { ...category, ...body, isSystem: false }
            categoryExists = true

            return route.fulfill({
                status: 201,
                contentType: 'application/json',
                body: JSON.stringify({ data: category }),
            })
        }

        return route.fulfill({
            status: 200,
            contentType: 'application/json',
            body: JSON.stringify({ data: categoryExists ? [category] : [], nextCursor: null }),
        })
    })

    await page.route(/\/api\/v1\/categories\/[^/]+$/, async (route) => {
        if (route.request().method() === 'PATCH') {
            const body = (await route.request().postDataJSON()) as Partial<typeof category>
            category = { ...category, ...body }
            return route.fulfill({
                status: 200,
                contentType: 'application/json',
                body: JSON.stringify({ data: category }),
            })
        }

        categoryExists = false
        section = { ...section, categories: [] }
        return route.fulfill({ status: 204 })
    })

    const loginPage = new LoginPage(page)
    await loginPage.goto()
    await loginPage.login('test@example.com', 'Password123')
    await page.goto('/categories')

    await expect(page.getByRole('heading', { name: 'Categories' })).toBeVisible()
    await expect(page.getByText('Food')).toBeVisible()

    await page.getByRole('button', { name: 'Add category to Food' }).click()
    await page.getByLabel('Category name').fill('Groceries')
    await chooseIconOption(page, 'Icon', 'Shopping cart')
    await selectSection(page, 'Food')
    await page.getByRole('button', { name: 'Create category' }).click()
    await expect(page.getByText('Groceries')).toBeVisible()

    await page.getByRole('button', { name: 'Edit category Groceries' }).click()
    await page.getByLabel('Category name').fill('Weekly groceries')
    await page.getByRole('button', { name: 'Save changes' }).click()
    await expect(page.getByText('Weekly groceries')).toBeVisible()

    await page.getByRole('button', { name: 'Edit category Weekly groceries' }).click()
    await page.getByRole('button', { name: 'Delete category' }).click()
    const confirmation = page.getByRole('alertdialog')
    await expect(confirmation.locator(':focus')).toBeVisible()
    await confirmation.getByRole('button', { name: 'Cancel' }).click()
    await expect(confirmation).not.toBeVisible()
    await expect(page.getByRole('button', { name: 'Delete category' })).toBeVisible()

    await page.getByRole('button', { name: 'Delete category' }).click()
    await confirmation.getByRole('button', { name: 'Delete category' }).click()
    await expect(
        page
            .getByRole('list', { name: 'Categories list' })
            .locator('span.text-sm.font-medium', { hasText: 'Weekly groceries' }),
    ).not.toBeVisible()

    await page.getByRole('button', { name: 'Edit section Food' }).click()
    await page.getByRole('button', { name: 'Delete section' }).click()
    await page.getByRole('alertdialog').getByRole('button', { name: 'Delete section' }).click()
    await expect(page.getByRole('heading', { name: 'Food' })).not.toBeVisible()
})

test('renames protected defaults without changing their identity or transaction relationships', async ({
    page,
}) => {
    await page.clock.install({ time: new Date(2026, 0, 15, 12) })
    await page.setViewportSize({ width: 1280, height: 900 })
    await mockAuthenticatedSession(page)

    const timestamp = '2026-01-01T00:00:00.000Z'
    type MockCategory = {
        id: string
        name: string
        icon: string
        sectionId: string
        isSystem: boolean
        createdAt: string
        updatedAt: string
    }
    type MockSection = {
        id: string
        name: string
        color: string
        isSystem: boolean
        categories: MockCategory[]
        createdAt: string
        updatedAt: string
    }
    type MockTransaction = {
        id: string
        type: 'INCOME' | 'EXPENSE'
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

    const defaultCategory: MockCategory = {
        id: 'category-default',
        name: 'Uncategorized',
        icon: 'coins',
        sectionId: 'section-default',
        isSystem: true,
        createdAt: timestamp,
        updatedAt: timestamp,
    }
    let sections: MockSection[] = [
        {
            id: 'section-default',
            name: 'Other',
            color: 'secondary',
            isSystem: true,
            categories: [defaultCategory],
            createdAt: timestamp,
            updatedAt: timestamp,
        },
        {
            id: 'section-food',
            name: 'Food',
            color: 'success',
            isSystem: false,
            categories: [
                {
                    id: 'category-groceries',
                    name: 'Groceries',
                    icon: 'shopping-cart',
                    sectionId: 'section-food',
                    isSystem: false,
                    createdAt: timestamp,
                    updatedAt: timestamp,
                },
            ],
            createdAt: timestamp,
            updatedAt: timestamp,
        },
    ]
    const account = {
        id: 'account-checking',
        name: 'Checking',
        isSystem: false,
        currentBalance: 1000,
        goal: null,
        color: 'primary',
        icon: 'wallet',
        createdAt: timestamp,
        updatedAt: timestamp,
    }
    let transactions: MockTransaction[] = [
        {
            id: 'transaction-before-rename',
            type: 'EXPENSE',
            amount: 25,
            date: '2026-01-10',
            merchant: 'Legacy expense',
            note: null,
            accountId: account.id,
            fromAccountId: null,
            toAccountId: null,
            categoryId: defaultCategory.id,
            createdAt: timestamp,
            updatedAt: timestamp,
        },
    ]
    let sectionUpdateBody: { name?: string; color?: string } | undefined
    let categoryUpdateBody: { name?: string; icon?: string; sectionId?: string } | undefined
    let createdTransactionBody:
        | {
              type: 'INCOME' | 'EXPENSE'
              amount: number
              date: string
              accountId: string
              categoryId: string
              merchant: string | null
              note: string | null
          }
        | undefined
    const deleteRequests: string[] = []

    const allCategories = () => sections.flatMap((section) => section.categories)
    const serializeTransaction = (transaction: MockTransaction) => {
        const category = allCategories().find(({ id }) => id === transaction.categoryId)
        return {
            ...transaction,
            account: {
                id: account.id,
                name: account.name,
                isSystem: account.isSystem,
                color: account.color,
                icon: account.icon,
            },
            category: category
                ? {
                      id: category.id,
                      name: category.name,
                      icon: category.icon,
                      sectionId: category.sectionId,
                  }
                : null,
        }
    }

    await page.route(/\/api\/v1\/sections(?:\?.*)?$/, (route) =>
        route.request().method() === 'GET'
            ? route.fulfill({
                  status: 200,
                  contentType: 'application/json',
                  body: JSON.stringify({ data: sections, nextCursor: null }),
              })
            : route.fulfill({ status: 405 }),
    )
    await page.route(/\/api\/v1\/sections\/[^/]+$/, async (route) => {
        const id = route.request().url().split('/').pop()
        if (route.request().method() === 'PATCH' && id) {
            sectionUpdateBody = (await route.request().postDataJSON()) as {
                name?: string
                color?: string
            }
            sections = sections.map((section) =>
                section.id === id ? { ...section, ...sectionUpdateBody } : section,
            )
            const updated = sections.find((section) => section.id === id)
            return route.fulfill({
                status: 200,
                contentType: 'application/json',
                body: JSON.stringify({ data: updated }),
            })
        }
        if (route.request().method() === 'DELETE') {
            deleteRequests.push(id ?? 'unknown section')
            return route.fulfill({ status: 204 })
        }
        return route.fulfill({ status: 405 })
    })
    await page.route(/\/api\/v1\/categories(?:\?.*)?$/, (route) =>
        route.fulfill({
            status: 200,
            contentType: 'application/json',
            body: JSON.stringify({ data: allCategories(), nextCursor: null }),
        }),
    )
    await page.route(/\/api\/v1\/categories\/[^/]+$/, async (route) => {
        const id = route.request().url().split('/').pop()
        if (route.request().method() === 'PATCH' && id) {
            categoryUpdateBody = (await route.request().postDataJSON()) as {
                name?: string
                icon?: string
                sectionId?: string
            }
            let updatedCategory: MockCategory | undefined
            sections = sections.map((section) => ({
                ...section,
                categories: section.categories.map((category) => {
                    if (category.id !== id) return category
                    updatedCategory = { ...category, ...categoryUpdateBody }
                    return updatedCategory
                }),
            }))
            return route.fulfill({
                status: 200,
                contentType: 'application/json',
                body: JSON.stringify({ data: updatedCategory }),
            })
        }
        if (route.request().method() === 'DELETE') {
            deleteRequests.push(id ?? 'unknown category')
            return route.fulfill({ status: 204 })
        }
        return route.fulfill({ status: 405 })
    })
    await page.route(/\/api\/v1\/accounts(?:\?.*)?$/, (route) =>
        route.fulfill({
            status: 200,
            contentType: 'application/json',
            body: JSON.stringify({ data: [account] }),
        }),
    )
    await page.route(/\/api\/v1\/transactions(?:\?.*)?$/, async (route) => {
        if (route.request().method() === 'POST') {
            createdTransactionBody = (await route.request().postDataJSON()) as NonNullable<
                typeof createdTransactionBody
            >
            const transaction: MockTransaction = {
                id: 'transaction-created',
                ...createdTransactionBody,
                fromAccountId: null,
                toAccountId: null,
                createdAt: timestamp,
                updatedAt: timestamp,
            }
            transactions = [...transactions, transaction]
            return route.fulfill({
                status: 201,
                contentType: 'application/json',
                body: JSON.stringify({ data: serializeTransaction(transaction) }),
            })
        }
        const url = new URL(route.request().url())
        const month = url.searchParams.get('month')
        const categoryId = url.searchParams.get('categoryId')
        const filtered = transactions.filter(
            (transaction) =>
                (!month || transaction.date.startsWith(month)) &&
                (!categoryId || transaction.categoryId === categoryId),
        )
        return route.fulfill({
            status: 200,
            contentType: 'application/json',
            body: JSON.stringify({
                data: filtered.map(serializeTransaction),
                meta: {
                    page: 1,
                    pageSize: 25,
                    total: filtered.length,
                    totalPages: filtered.length ? 1 : 0,
                },
            }),
        })
    })

    const loginPage = new LoginPage(page)
    await loginPage.goto()
    await loginPage.login('test@example.com', 'Password123')
    await page.goto('/categories')

    await expect(page.getByRole('button', { name: 'Edit section Other' })).toBeVisible()
    await page.getByRole('button', { name: 'Edit section Other' }).click()
    const defaultSectionDialog = page.getByRole('dialog', { name: 'Edit section' })
    await expect(defaultSectionDialog).toContainText('This is your default section')
    await expect(defaultSectionDialog.getByRole('button', { name: 'Delete section' })).toHaveCount(
        0,
    )
    await defaultSectionDialog.getByLabel('Section name').fill('General')
    await defaultSectionDialog.getByRole('radio', { name: 'Info color' }).click()
    await defaultSectionDialog.getByRole('button', { name: 'Save changes' }).click()
    await expect(page.getByRole('heading', { name: 'General' })).toBeVisible()
    expect(sectionUpdateBody).toEqual({ name: 'General', color: 'info' })
    expect(sections[0]).toMatchObject({
        id: 'section-default',
        isSystem: true,
        categories: [{ id: 'category-default', sectionId: 'section-default' }],
    })

    await expect(page.getByText('Default', { exact: true })).toHaveCount(2)
    await page.getByRole('button', { name: 'Edit category Uncategorized' }).click()
    const defaultCategoryDialog = page.getByRole('dialog', { name: 'Edit category' })
    const categorySection = defaultCategoryDialog.getByRole('combobox', { name: 'Section' })
    await expect(categorySection).toContainText('General')
    await expect(categorySection).toBeDisabled()
    await expect(
        defaultCategoryDialog.getByRole('button', { name: 'Delete category' }),
    ).toHaveCount(0)
    await defaultCategoryDialog.getByLabel('Category name').fill('Miscellaneous')
    await chooseIconOption(page, 'Icon', 'Banknote')
    await defaultCategoryDialog.getByRole('button', { name: 'Save changes' }).click()
    await expect(page.getByRole('button', { name: 'Edit category Miscellaneous' })).toBeVisible()
    expect(categoryUpdateBody).toEqual({
        name: 'Miscellaneous',
        icon: 'banknote',
        sectionId: 'section-default',
    })
    expect(sections[0]).toMatchObject({
        id: 'section-default',
        isSystem: true,
        categories: [
            {
                id: 'category-default',
                name: 'Miscellaneous',
                icon: 'banknote',
                sectionId: 'section-default',
                isSystem: true,
            },
        ],
    })
    await expect(page.getByText('Default', { exact: true })).toHaveCount(2)

    expect(deleteRequests).toEqual([])
    await page.setViewportSize({ width: 390, height: 844 })
    await page.goto('/transactions/list?month=2026-01')
    const legacyRow = page.getByRole('button').filter({ hasText: 'Legacy expense' })
    await expect(legacyRow).toContainText('Miscellaneous')
    await expect(legacyRow.locator('.lucide-banknote')).toBeVisible()

    await page.getByTestId('primary-action-button').click()
    const transactionDialog = page.getByRole('dialog', { name: 'New Transaction' })
    const categoryTrigger = transactionDialog.getByRole('button', {
        name: 'Category: Miscellaneous',
    })
    await expect(categoryTrigger).toBeVisible()
    await expect(categoryTrigger.locator('.lucide-banknote')).toBeVisible()
    await transactionDialog.getByLabel('Amount').fill('40')
    await chooseOption(page, 'Account', 'Checking')
    await transactionDialog.getByLabel('Merchant (optional)').fill('New expense')
    await transactionDialog.getByRole('button', { name: 'Save' }).click()
    await expect.poll(() => createdTransactionBody?.categoryId).toBe('category-default')
    await expect(page.getByText('New expense')).toBeVisible()

    await page.goto('/transactions/list?month=2026-01&categoryId=category-default')
    await expect(page.getByText('Legacy expense')).toBeVisible()
    await expect(page.getByText('New expense')).toBeVisible()
})

test('a new user can create a section and then organize a category inside it', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await mockAuthenticatedSession(page)

    let section: Record<string, unknown> | null = null
    let category: Record<string, unknown> | null = null

    await page.route(/\/api\/v1\/sections(?:\?.*)?$/, async (route) => {
        if (route.request().method() === 'POST') {
            const body = (await route.request().postDataJSON()) as { name: string; color: string }
            section = {
                id: 'section-new',
                name: body.name,
                color: body.color,
                isSystem: false,
                categories: category ? [category] : [],
                createdAt: '2026-01-01T00:00:00.000Z',
                updatedAt: '2026-01-01T00:00:00.000Z',
            }
            return route.fulfill({
                status: 201,
                contentType: 'application/json',
                body: JSON.stringify({ data: section }),
            })
        }

        return route.fulfill({
            status: 200,
            contentType: 'application/json',
            body: JSON.stringify({ data: section ? [section] : [], nextCursor: null }),
        })
    })

    await page.route(/\/api\/v1\/categories(?:\?.*)?$/, async (route) => {
        if (route.request().method() === 'POST') {
            const body = (await route.request().postDataJSON()) as {
                name: string
                icon: string
                sectionId: string
            }
            category = {
                id: 'category-new',
                ...body,
                isSystem: false,
                createdAt: '2026-01-01T00:00:00.000Z',
                updatedAt: '2026-01-01T00:00:00.000Z',
            }
            if (section) section = { ...section, categories: [category] }
            return route.fulfill({
                status: 201,
                contentType: 'application/json',
                body: JSON.stringify({ data: category }),
            })
        }

        return route.fulfill({
            status: 200,
            contentType: 'application/json',
            body: JSON.stringify({ data: category ? [category] : [], nextCursor: null }),
        })
    })

    await page.route(/\/api\/v1\/categories\/[^/]+$/, async (route) => {
        if (route.request().method() === 'PATCH') {
            const body = (await route.request().postDataJSON()) as Partial<
                NonNullable<typeof category>
            >
            category = { ...category, ...body }
            if (section) section = { ...section, categories: [category] }
        }

        return route.fulfill({
            status: 200,
            contentType: 'application/json',
            body: JSON.stringify({ data: category }),
        })
    })

    const loginPage = new LoginPage(page)
    await loginPage.goto()
    await loginPage.login('test@example.com', 'Password123')
    await page.goto('/categories')

    await expect(page.getByRole('heading', { name: 'No categories yet' })).toBeVisible()
    await page.getByRole('button', { name: 'Add section' }).click()
    await page.getByLabel('Section name').fill('Food')
    await page.getByRole('button', { name: 'Create section' }).click()
    await expect(page.getByText('Food')).toBeVisible()

    await page.getByRole('button', { name: 'Add category to Food' }).click()
    await page.getByLabel('Category name').fill('Groceries')
    await chooseIconOption(page, 'Icon', 'Shopping cart')
    await selectSection(page, 'Food')
    await page.getByRole('button', { name: 'Create category' }).click()

    await expect(page.getByText('Groceries')).toBeVisible()
    await page.getByRole('button', { name: 'Edit category Groceries' }).click()
    await page.getByLabel('Category name').fill('Weekly groceries')
    await page.getByRole('button', { name: 'Save changes' }).click()
    await expect(page.getByText('Weekly groceries')).toBeVisible()
})

test('category layout and dialogs adapt across responsive viewports', async ({ page }) => {
    await mockAuthenticatedSession(page)

    const sectionName = 'Household essentials and everyday expenses'
    const categoryName = 'Groceries and fresh produce for the entire household throughout the month'
    const section = {
        id: 'section-responsive',
        name: sectionName,
        color: 'success',
        categories: [
            {
                id: 'category-responsive',
                name: categoryName,
                icon: 'shopping-cart',
                sectionId: 'section-responsive',
                createdAt: '2026-01-01T00:00:00.000Z',
                updatedAt: '2026-01-01T00:00:00.000Z',
            },
        ],
        createdAt: '2026-01-01T00:00:00.000Z',
        updatedAt: '2026-01-01T00:00:00.000Z',
    }

    await page.route(/\/api\/v1\/sections(?:\?.*)?$/, (route) =>
        route.fulfill({
            status: 200,
            contentType: 'application/json',
            body: JSON.stringify({ data: [section], nextCursor: null }),
        }),
    )
    await page.route(/\/api\/v1\/categories(?:\?.*)?$/, (route) =>
        route.fulfill({
            status: 200,
            contentType: 'application/json',
            body: JSON.stringify({ data: section.categories, nextCursor: null }),
        }),
    )

    const loginPage = new LoginPage(page)
    await loginPage.goto()
    await loginPage.login('test@example.com', 'Password123')
    await page.goto('/categories')
    await expect(page.getByRole('heading', { name: sectionName })).toBeVisible()
    await expect(page.getByText(categoryName)).toBeVisible()

    for (const width of [320, 430, 768, 1280]) {
        await page.setViewportSize({ width, height: 900 })
        await expect(
            page.getByRole('button', { name: `Edit category ${categoryName}` }),
        ).toBeVisible()
        expect(
            await page.evaluate(
                () => document.documentElement.scrollWidth <= document.documentElement.clientWidth,
            ),
        ).toBe(true)

        if (width < 1024) {
            const navigation = page.getByTestId('mobile-bottom-nav')
            await expect(navigation).toBeVisible()
            const editButton = page.getByRole('button', { name: `Edit category ${categoryName}` })
            await editButton.scrollIntoViewIfNeeded()
            const actionBounds = await editButton.boundingBox()
            const navigationBounds = await navigation.boundingBox()
            expect(actionBounds).not.toBeNull()
            expect(navigationBounds).not.toBeNull()
            expect(actionBounds!.y + actionBounds!.height).toBeLessThanOrEqual(navigationBounds!.y)
        }
    }

    await page.setViewportSize({ width: 320, height: 320 })
    await page.locator('html').evaluate((element) => element.classList.add('dark'))
    await page.getByRole('button', { name: `Edit category ${categoryName}` }).click()
    const editDialog = page.getByRole('dialog', { name: 'Edit category' })
    await expect(editDialog).toBeVisible()
    const editDialogBounds = await editDialog.boundingBox()
    expect(editDialogBounds).not.toBeNull()
    expect(editDialogBounds!.x).toBeGreaterThanOrEqual(0)
    expect(editDialogBounds!.x + editDialogBounds!.width).toBeLessThanOrEqual(320)
    await page.keyboard.press('Escape')
    await expect(editDialog).not.toBeVisible()

    await page.getByRole('button', { name: `Add category to ${sectionName}` }).click()
    const dialog = page.getByRole('dialog', { name: 'Create category' })
    await expect(dialog).toBeVisible()

    const dialogBounds = await dialog.boundingBox()
    expect(dialogBounds).not.toBeNull()
    expect(dialogBounds!.x).toBeGreaterThanOrEqual(0)
    expect(dialogBounds!.x + dialogBounds!.width).toBeLessThanOrEqual(320)
    expect(
        await page.evaluate(
            () => document.documentElement.scrollWidth <= document.documentElement.clientWidth,
        ),
    ).toBe(true)

    const dialogDimensions = await dialog.evaluate((element) => ({
        clientHeight: element.clientHeight,
        scrollHeight: element.scrollHeight,
    }))
    expect(dialogDimensions.scrollHeight).toBeGreaterThan(dialogDimensions.clientHeight)
    await dialog.evaluate((element) => {
        element.scrollTop = element.scrollHeight
    })
    await expect(dialog.getByRole('button', { name: 'Create category' })).toBeVisible()
})
