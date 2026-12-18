import { expect, type Route, test } from '@playwright/test'

import { mockAuthenticatedSession } from './auth-fixtures.js'
import { chooseOption, selectDate } from './form-helpers.js'
import { LoginPage } from './pages/login.page.js'

type Transaction = {
    id: string
    type: 'INCOME' | 'EXPENSE' | 'TRANSFER'
    amount: number
    date: string
    merchant: string | null
    note: string | null
    accountId: string | null
    fromAccountId: string | null
    toAccountId: string | null
    categoryId: string | null
    createdAt: string
    updatedAt: string
    account?: {
        id: string
        name: string
        isSystem: boolean
        color: string
        icon: string
    } | null
}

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

const createAccount = (
    id: string,
    name: string,
    currentBalance: number,
    isSystem = false,
): Account => ({
    id,
    name,
    isSystem,
    currentBalance,
    goal: null,
    color: 'primary',
    icon: 'wallet',
    createdAt: timestamp,
    updatedAt: timestamp,
})

const createTransaction = (id: string, overrides: Partial<Transaction> = {}): Transaction => ({
    id,
    type: 'EXPENSE',
    amount: 25,
    date: '2026-01-15',
    merchant: 'Test transaction',
    note: null,
    accountId: 'checking',
    fromAccountId: null,
    toAccountId: null,
    categoryId: 'category-uncategorized',
    createdAt: timestamp,
    updatedAt: timestamp,
    ...overrides,
})

const monthOf = (date: string) => date.slice(0, 7)

const setupTransactionApi = async (
    page: Parameters<typeof mockAuthenticatedSession>[0],
    initialTransactions: Transaction[] = [],
    options: {
        failCreate?: boolean
        failDelete?: boolean
        failOverviewCount?: number
        deletePending?: Promise<void>
        onDeleteRequest?: () => void
        checkingAccountName?: string
        accounts?: Account[]
        onCreateRequest?: (body: Omit<Transaction, 'id' | 'createdAt' | 'updatedAt'>) => void
    } = {},
) => {
    const accounts = options.accounts ?? [
        createAccount('checking', options.checkingAccountName ?? 'Checking', 1000),
        createAccount('savings', 'Savings', 500),
    ]
    const transactions = [...initialTransactions]
    let nextId = 1
    let overviewRequestCount = 0

    const getBalance = (account: Account) => {
        let balance = account.currentBalance
        for (const transaction of transactions) {
            if (transaction.type === 'INCOME' && transaction.accountId === account.id)
                balance += transaction.amount
            if (transaction.type === 'EXPENSE' && transaction.accountId === account.id)
                balance -= transaction.amount
            if (transaction.type === 'TRANSFER' && transaction.fromAccountId === account.id)
                balance -= transaction.amount
            if (transaction.type === 'TRANSFER' && transaction.toAccountId === account.id)
                balance += transaction.amount
        }
        return balance
    }

    await page.route(/\/api\/v1\/accounts(?:\?.*)?$/, async (route) => {
        const data = accounts.map((account) => ({
            ...account,
            currentBalance: getBalance(account),
        }))
        return route.fulfill({
            status: 200,
            contentType: 'application/json',
            body: JSON.stringify({ data }),
        })
    })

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

    await page.route(/\/api\/v1\/budgets(?:\?.*)?$/, (route) =>
        route.fulfill({
            status: 200,
            contentType: 'application/json',
            body: JSON.stringify({ data: [] }),
        }),
    )

    await page.route(/\/api\/v1\/summary\/monthly(?:\?.*)?$/, (route) => {
        const url = new URL(route.request().url())
        const month = url.searchParams.get('month') ?? '2026-01'
        const [year, monthNumber] = month.split('-').map(Number)
        const monthTransactions = transactions.filter(
            (transaction) => monthOf(transaction.date) === month,
        )
        const total = (type: Transaction['type']) =>
            monthTransactions
                .filter((transaction) => transaction.type === type)
                .reduce((sum, transaction) => sum + transaction.amount, 0)
        const recentTransactions = monthTransactions.slice(0, 5).map((transaction) => {
            const account = accounts.find(({ id }) => id === transaction.accountId)
            return account
                ? {
                      ...transaction,
                      account: {
                          id: account.id,
                          name: account.name,
                          isSystem: account.isSystem,
                          color: account.color,
                          icon: account.icon,
                      },
                  }
                : transaction
        })
        return route.fulfill({
            status: 200,
            contentType: 'application/json',
            body: JSON.stringify({
                data: {
                    month,
                    period: {
                        startDate: `${month}-01`,
                        endDate: new Date(Date.UTC(year, monthNumber, 0))
                            .toISOString()
                            .slice(0, 10),
                    },
                    totals: {
                        incomeTotal: total('INCOME'),
                        expenseTotal: total('EXPENSE'),
                        transferTotal: total('TRANSFER'),
                        netTotal: total('INCOME') - total('EXPENSE'),
                        transactionCount: monthTransactions.length,
                    },
                    topExpenseCategories: [],
                    topIncomeCategories: [],
                    accountBreakdown: [],
                    recentTransactions,
                },
            }),
        })
    })

    await page.route(/\/api\/v1\/transactions(?:\?.*)?$/, async (route) => {
        if (route.request().method() === 'POST') {
            if (options.failCreate) {
                return route.fulfill({
                    status: 500,
                    contentType: 'application/json',
                    body: JSON.stringify({
                        error: {
                            code: 'INTERNAL_ERROR',
                            message: 'Unable to save transaction',
                        },
                    }),
                })
            }
            const body = (await route.request().postDataJSON()) as Omit<
                Transaction,
                'id' | 'createdAt' | 'updatedAt'
            >
            options.onCreateRequest?.(body)
            const transaction = createTransaction(`transaction-${nextId++}`, body)
            transactions.push(transaction)
            return route.fulfill({
                status: 201,
                contentType: 'application/json',
                body: JSON.stringify({ data: transaction }),
            })
        }

        const url = new URL(route.request().url())
        const month = url.searchParams.get('month')
        const startDate = url.searchParams.get('startDate')
        const endDate = url.searchParams.get('endDate')
        const search = url.searchParams.get('search')
        const type = url.searchParams.get('type')
        const accountId = url.searchParams.get('accountId')
        const categoryId = url.searchParams.get('categoryId')
        const pageNumber = Number(url.searchParams.get('page') ?? 1)
        const pageSize = Number(url.searchParams.get('pageSize') ?? 25)
        const filteredTransactions = transactions.filter(
            (transaction) =>
                (!month || monthOf(transaction.date) === month) &&
                (!startDate || transaction.date >= startDate) &&
                (!endDate || transaction.date <= endDate) &&
                (!search ||
                    transaction.merchant?.includes(search) ||
                    transaction.note?.includes(search)) &&
                (!type || transaction.type === type) &&
                (!accountId || transaction.accountId === accountId) &&
                (!categoryId || transaction.categoryId === categoryId),
        )
        const data = filteredTransactions
            .slice((pageNumber - 1) * pageSize, pageNumber * pageSize)
            .map((transaction) => {
                const account = accounts.find(({ id }) => id === transaction.accountId)
                return account
                    ? {
                          ...transaction,
                          account: {
                              id: account.id,
                              name: account.name,
                              isSystem: account.isSystem,
                              color: account.color,
                              icon: account.icon,
                          },
                      }
                    : transaction
            })
        return route.fulfill({
            status: 200,
            contentType: 'application/json',
            body: JSON.stringify({
                data,
                meta: {
                    page: pageNumber,
                    pageSize,
                    total: filteredTransactions.length,
                    totalPages: Math.ceil(filteredTransactions.length / pageSize),
                },
            }),
        })
    })

    await page.route(/\/api\/v1\/transactions\/[^/]+$/, async (route) => {
        const id = route.request().url().split('/').pop() as string
        const transactionIndex = transactions.findIndex((item) => item.id === id)
        const transaction = transactions[transactionIndex]
        if (!transaction) return route.fulfill({ status: 404 })

        if (route.request().method() === 'PATCH') {
            Object.assign(transaction, await route.request().postDataJSON(), {
                updatedAt: timestamp,
            })
        } else if (route.request().method() === 'DELETE') {
            options.onDeleteRequest?.()
            if (options.failDelete) {
                return route.fulfill({
                    status: 500,
                    contentType: 'application/json',
                    body: JSON.stringify({
                        error: {
                            code: 'INTERNAL_ERROR',
                            message: 'Unable to delete transaction',
                        },
                    }),
                })
            }
            if (options.deletePending) await options.deletePending
            transactions.splice(transactionIndex, 1)
            return route.fulfill({ status: 204 })
        }

        return route.fulfill({
            status: 200,
            contentType: 'application/json',
            body: JSON.stringify({ data: transaction }),
        })
    })

    await page.route(/\/api\/v1\/transactions\/overview(?:\?.*)?$/, async (route) => {
        overviewRequestCount += 1
        if (overviewRequestCount <= (options.failOverviewCount ?? 0)) {
            return route.fulfill({
                status: 500,
                contentType: 'application/json',
                body: JSON.stringify({
                    error: {
                        code: 'INTERNAL_ERROR',
                        message: 'Overview temporarily unavailable',
                    },
                }),
            })
        }

        const url = new URL(route.request().url())
        const month = url.searchParams.get('month') ?? '2026-01'
        const search = url.searchParams.get('search')
        const type = url.searchParams.get('type')
        const accountId = url.searchParams.get('accountId')
        const categoryId = url.searchParams.get('categoryId')
        const matchingTransactions = transactions.filter(
            (transaction) =>
                monthOf(transaction.date) === month &&
                (!search ||
                    transaction.merchant?.includes(search) ||
                    transaction.note?.includes(search)) &&
                (!type || transaction.type === type) &&
                (!accountId || transaction.accountId === accountId) &&
                (!categoryId || transaction.categoryId === categoryId),
        )
        const totalsByType = (transactionType: Transaction['type']) =>
            matchingTransactions
                .filter((transaction) => transaction.type === transactionType)
                .reduce((total, transaction) => total + transaction.amount, 0)
        const incomeTotal = totalsByType('INCOME')
        const expenseTotal = totalsByType('EXPENSE')
        const transferTotal = totalsByType('TRANSFER')
        const [year, monthNumber] = month.split('-').map(Number)
        const daysInMonth = new Date(Date.UTC(year ?? 2026, monthNumber ?? 1, 0)).getUTCDate()
        const dailyCashFlow = Array.from({ length: daysInMonth }, (_, index) => {
            const date = `${month}-${String(index + 1).padStart(2, '0')}`
            const transactionsForDay = matchingTransactions.filter(
                (transaction) => transaction.date === date,
            )
            const sum = (transactionType: Transaction['type']) =>
                transactionsForDay
                    .filter((transaction) => transaction.type === transactionType)
                    .reduce((total, transaction) => total + transaction.amount, 0)
            const dailyIncome = sum('INCOME')
            const dailyExpense = sum('EXPENSE')

            return {
                date,
                incomeTotal: dailyIncome,
                expenseTotal: dailyExpense,
                transferTotal: sum('TRANSFER'),
                netTotal: dailyIncome - dailyExpense,
            }
        })
        const expenseCategories = new Map<
            string | null,
            { total: number; transactionCount: number }
        >()
        for (const transaction of matchingTransactions) {
            if (transaction.type !== 'EXPENSE') continue
            const categoryId = transaction.categoryId
            const current = expenseCategories.get(categoryId) ?? { total: 0, transactionCount: 0 }
            current.total += transaction.amount
            current.transactionCount += 1
            expenseCategories.set(categoryId, current)
        }
        const expenseBreakdown = [...expenseCategories.entries()]
            .sort(
                ([leftId, left], [rightId, right]) =>
                    right.total - left.total || (leftId ?? '').localeCompare(rightId ?? ''),
            )
            .map(([categoryId, totals]) => {
                const hasDefaultCategory = categoryId === 'category-uncategorized'
                return {
                    categoryId,
                    name: hasDefaultCategory ? 'Uncategorized' : null,
                    icon: hasDefaultCategory ? 'coins' : null,
                    section: hasDefaultCategory
                        ? { id: 'section-other', name: 'Other', color: 'secondary' }
                        : null,
                    total: totals.total,
                    transactionCount: totals.transactionCount,
                    percentage: expenseTotal === 0 ? 0 : (totals.total / expenseTotal) * 100,
                }
            })

        return route.fulfill({
            status: 200,
            contentType: 'application/json',
            body: JSON.stringify({
                data: {
                    month,
                    totals: {
                        incomeTotal,
                        expenseTotal,
                        transferTotal,
                        netTotal: incomeTotal - expenseTotal,
                        transactionCount: matchingTransactions.length,
                    },
                    counts: {
                        income: matchingTransactions.filter(({ type }) => type === 'INCOME').length,
                        expense: matchingTransactions.filter(({ type }) => type === 'EXPENSE')
                            .length,
                        transfer: matchingTransactions.filter(({ type }) => type === 'TRANSFER')
                            .length,
                    },
                    dailyCashFlow,
                    expenseBreakdown,
                },
            }),
        })
    })

    return { accounts, transactions }
}

const login = async (page: Parameters<typeof mockAuthenticatedSession>[0]) => {
    const loginPage = new LoginPage(page)
    await loginPage.goto()
    await loginPage.login('test@example.com', 'Password123')
    await page.waitForURL(/\/dashboard/)
}

test('normalizes legacy links and shares month and filter state between Overview and History', async ({
    page,
}) => {
    await mockAuthenticatedSession(page)
    await setupTransactionApi(page)
    await login(page)
    await page.goto(
        '/transactions/list?period=weekly&week=2026-11-23&search=coffee&type=EXPENSE&page=3&source=test',
    )
    await expect.poll(() => new URL(page.url()).searchParams.get('month')).toBe('2026-11')
    const normalizedUrl = new URL(page.url())
    expect(normalizedUrl.searchParams.has('period')).toBe(false)
    expect(normalizedUrl.searchParams.has('week')).toBe(false)
    expect(normalizedUrl.searchParams.has('page')).toBe(false)

    await expect(page.getByRole('navigation', { name: 'Transactions views' })).toBeVisible()
    await expect(page.getByRole('link', { name: 'History' })).toHaveAttribute(
        'aria-current',
        'page',
    )
    await expect(page.getByLabel('Go to previous month')).toBeVisible()
    await expect(
        page.getByRole('button', {
            name: 'Open transaction filters: November 2026, 2 active filters',
        }),
    ).toBeVisible()

    await page
        .getByRole('navigation', { name: 'Transactions views' })
        .getByRole('link', { name: 'Overview' })
        .click()
    await expect(page).toHaveURL(
        '/transactions?source=test&month=2026-11&search=coffee&type=EXPENSE',
    )
    await expect(page.getByRole('heading', { name: 'Monthly totals' })).toBeVisible()
    await expect(page.getByText('No matching transactions')).toBeVisible()
    await expect(page.getByText('0 transactions')).toBeVisible()

    await page
        .getByRole('navigation', { name: 'Transactions views' })
        .getByRole('link', { name: 'History' })
        .click()
    await expect(page).toHaveURL(
        '/transactions/list?source=test&month=2026-11&search=coffee&type=EXPENSE',
    )
    await expect(page.getByText('No transactions found')).toBeVisible()
})

test('loads filtered Overview aggregates without requesting a transaction list for count', async ({
    page,
}) => {
    await mockAuthenticatedSession(page)
    await setupTransactionApi(page, [
        createTransaction('overview-match', {
            date: '2026-11-18',
            merchant: 'market purchase',
            amount: 75,
        }),
        createTransaction('overview-no-match', {
            date: '2026-11-19',
            merchant: 'coffee',
            amount: 20,
        }),
    ])
    await login(page)
    const overviewRequests: URL[] = []
    let historyRequestCount = 0
    page.on('request', (request) => {
        const url = new URL(request.url())
        if (request.method() !== 'GET') return
        if (url.pathname.endsWith('/api/v1/transactions/overview')) overviewRequests.push(url)
        if (url.pathname.endsWith('/api/v1/transactions')) historyRequestCount += 1
    })

    await page.goto('/transactions?month=2026-11&type=EXPENSE&accountId=checking&search=market')
    await expect(page.getByRole('heading', { name: 'Monthly totals' })).toBeVisible()
    await expect(page.getByText('1 expense transaction')).toBeVisible()
    await expect(page.getByText('1 transaction')).toBeVisible()
    expect(overviewRequests).toHaveLength(1)
    expect(historyRequestCount).toBe(0)
    expect(overviewRequests[0]?.searchParams.get('month')).toBe('2026-11')
    expect(overviewRequests[0]?.searchParams.get('type')).toBe('EXPENSE')
    expect(overviewRequests[0]?.searchParams.get('accountId')).toBe('checking')
    expect(overviewRequests[0]?.searchParams.get('search')).toBe('market')
    for (const unsupported of ['page', 'pageSize', 'startDate', 'endDate']) {
        expect(overviewRequests[0]?.searchParams.has(unsupported)).toBe(false)
    }

    await page
        .getByRole('navigation', { name: 'Transactions views' })
        .getByRole('link', { name: 'History' })
        .click()
    await expect(page).toHaveURL(
        '/transactions/list?month=2026-11&search=market&type=EXPENSE&accountId=checking',
    )
    await expect(page.getByText('market purchase')).toBeVisible()
    await page
        .getByRole('navigation', { name: 'Transactions views' })
        .getByRole('link', { name: 'Overview' })
        .click()
    await expect(page).toHaveURL(
        '/transactions?month=2026-11&search=market&type=EXPENSE&accountId=checking',
    )
})

test('retries an initial overview error and renders the empty month state', async ({ page }) => {
    await mockAuthenticatedSession(page)
    await setupTransactionApi(page, [], { failOverviewCount: 4 })
    await login(page)
    await page.goto('/transactions?month=2026-01')

    const errorAlert = page.getByRole('alert')
    await expect(errorAlert).toContainText('Could not load transaction overview', {
        timeout: 15_000,
    })
    await expect(errorAlert).toContainText('Overview temporarily unavailable')
    await errorAlert.getByRole('button', { name: 'Retry' }).click()

    await expect(page.getByText('No transactions this month')).toBeVisible()
    await expect(page.getByRole('heading', { name: 'Monthly totals' })).toBeVisible()
    await expect(page.getByText('0 transactions')).toBeVisible()
})

test('keeps transaction failure alerts evenly spaced and retries count with page data', async ({
    page,
}) => {
    test.setTimeout(90_000)
    let backendAvailable = false
    const unavailable = async (route: Route, message: string) =>
        route.fulfill({
            status: 503,
            contentType: 'application/json',
            body: JSON.stringify({ error: { code: 'INTERNAL_ERROR', message } }),
        })

    await mockAuthenticatedSession(page)
    await page.route(/\/api\/v1\/accounts(?:\?.*)?$/, (route) =>
        backendAvailable
            ? route.fulfill({
                  status: 200,
                  contentType: 'application/json',
                  body: JSON.stringify({ data: [] }),
              })
            : unavailable(route, 'Accounts unavailable'),
    )
    await page.route(/\/api\/v1\/sections(?:\?.*)?$/, (route) =>
        backendAvailable
            ? route.fulfill({
                  status: 200,
                  contentType: 'application/json',
                  body: JSON.stringify({ data: [], nextCursor: null }),
              })
            : unavailable(route, 'Categories unavailable'),
    )
    await page.route(/\/api\/v1\/transactions\/overview(?:\?.*)?$/, (route) =>
        backendAvailable
            ? route.fulfill({
                  status: 200,
                  contentType: 'application/json',
                  body: JSON.stringify({
                      data: {
                          month: '2026-11',
                          totals: {
                              incomeTotal: 0,
                              expenseTotal: 25,
                              transferTotal: 0,
                              netTotal: -25,
                              transactionCount: 2,
                          },
                          counts: { income: 0, expense: 2, transfer: 0 },
                          dailyCashFlow: [],
                          expenseBreakdown: [],
                      },
                  }),
              })
            : unavailable(route, 'Overview unavailable'),
    )
    await page.route(/\/api\/v1\/transactions(?:\?.*)?$/, (route) =>
        backendAvailable
            ? route.fulfill({
                  status: 200,
                  contentType: 'application/json',
                  body: JSON.stringify({
                      data: [],
                      meta: { page: 1, pageSize: 25, total: 2, totalPages: 1 },
                  }),
              })
            : unavailable(route, 'Transactions unavailable'),
    )
    await login(page)

    const expectAlertGaps = async () => {
        const alerts = page.locator('main [role="alert"], main [role="status"]').filter({
            hasText:
                /Accounts unavailable|Categories unavailable|Overview unavailable|Transactions unavailable/,
        })
        await expect(alerts).toHaveCount(3, { timeout: 15_000 })
        const boxes = await alerts.evaluateAll((elements) =>
            elements.map((element) => {
                const { y, height } = element.getBoundingClientRect()
                return { y, height }
            }),
        )
        for (let index = 1; index < boxes.length; index += 1) {
            const previous = boxes[index - 1]
            const current = boxes[index]
            if (!previous || !current) {
                throw new Error('Expected three rendered transaction error alerts.')
            }
            expect(Math.abs(current.y - previous.y - previous.height - 12)).toBeLessThan(1)
        }
        await expect(page.getByText('Transaction count unavailable')).toBeVisible()
        await expect(page.getByText('Retry transaction count')).toHaveCount(0)
    }

    for (const path of ['/transactions?month=2026-11', '/transactions/list?month=2026-11']) {
        backendAvailable = false
        await page.setViewportSize({ width: 390, height: 844 })
        await page.goto(path)
        await expect(page.getByText('Accounts unavailable')).toBeVisible({ timeout: 15_000 })
        await expect(page.getByText('Categories unavailable')).toBeVisible({ timeout: 15_000 })
        await expect(
            page.getByText(
                path.startsWith('/transactions/list')
                    ? 'Transactions unavailable'
                    : 'Overview unavailable',
            ),
        ).toBeVisible({ timeout: 15_000 })
        await expectAlertGaps()

        await page.setViewportSize({ width: 1280, height: 900 })
        await page.locator('html').evaluate((element) => element.classList.add('dark'))
        await expectAlertGaps()
        await page.locator('html').evaluate((element) => element.classList.remove('dark'))

        await page.reload()
        await expect(page.getByText('Accounts unavailable')).toBeVisible({ timeout: 15_000 })
        await expect(page.getByText('Categories unavailable')).toBeVisible({ timeout: 15_000 })
        await expect(
            page.getByText(
                path.startsWith('/transactions/list')
                    ? 'Transactions unavailable'
                    : 'Overview unavailable',
            ),
        ).toBeVisible({ timeout: 15_000 })
        await expectAlertGaps()

        backendAvailable = true
        await page.getByRole('button', { name: 'Retry accounts' }).click()
        await expect(page.getByText('Accounts unavailable')).toHaveCount(0)
        await page.getByRole('button', { name: 'Retry categories' }).click()
        await expect(page.getByText('Categories unavailable')).toHaveCount(0)
        await page.getByRole('alert').getByRole('button', { name: 'Retry' }).click()
        await expect(page.getByText('Transaction count unavailable')).toHaveCount(0)
        await expect(page.getByText('2 transactions', { exact: true })).toBeVisible()
    }
})

test('refreshes Overview after creating a transaction on mobile without horizontal overflow', async ({
    page,
}) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await page.clock.install({ time: new Date(2026, 0, 15, 12) })
    await mockAuthenticatedSession(page)
    await setupTransactionApi(page)
    const overviewRequests: URL[] = []
    page.on('request', (request) => {
        const url = new URL(request.url())
        if (request.method() === 'GET' && url.pathname.endsWith('/api/v1/transactions/overview')) {
            overviewRequests.push(url)
        }
    })
    await login(page)
    await page.goto('/transactions?month=2026-01')
    await expect(page.getByText('No transactions this month')).toBeVisible()
    await page.getByTestId('primary-action-button').click()
    const dialog = page.getByRole('dialog', { name: 'New Transaction' })
    await dialog.getByLabel('Amount').fill('75')
    await chooseOption(page, 'Account', 'Checking')
    await dialog.getByLabel('Merchant (optional)').fill('Overview purchase')
    await dialog.getByRole('button', { name: 'Save' }).click()

    await expect(page.getByText('1 expense transaction')).toBeVisible()
    await expect(page.getByText('1 transaction')).toBeVisible()
    await expect.poll(() => overviewRequests.length).toBeGreaterThan(1)
    const dimensions = await page.evaluate(() => ({
        clientWidth: document.documentElement.clientWidth,
        scrollWidth: document.documentElement.scrollWidth,
    }))
    expect(dimensions.scrollWidth).toBeLessThanOrEqual(dimensions.clientWidth)
})

test('applies transaction filters without changing month or issuing draft requests', async ({
    page,
}) => {
    await page.clock.install({ time: new Date(2026, 10, 30, 12) })
    await page.setViewportSize({ width: 390, height: 844 })
    await mockAuthenticatedSession(page)
    await setupTransactionApi(page, [
        createTransaction('inside-match', {
            date: '2026-11-25',
            merchant: 'coffee shop',
        }),
        createTransaction('inside-other', {
            date: '2026-11-26',
            merchant: 'fuel',
        }),
        createTransaction('outside-match', {
            date: '2026-12-01',
            merchant: 'coffee shop',
        }),
    ])
    const transactionRequests: URL[] = []
    page.on('request', (request) => {
        const url = new URL(request.url())
        if (request.method() === 'GET' && url.pathname.endsWith('/api/v1/transactions')) {
            transactionRequests.push(url)
        }
    })
    await login(page)

    await page.goto('/transactions/list?month=2026-11')
    await expect(page.getByText('coffee shop')).toBeVisible()
    await expect(page.getByText('fuel')).toBeVisible()
    expect(transactionRequests).toHaveLength(1)

    await page.getByRole('button', { name: 'Open transaction filters: November 2026' }).click()
    const dialog = page.getByRole('dialog', { name: 'Filters' })
    await expect(dialog.getByLabel('Month')).toBeHidden()
    await expect(dialog.getByLabel('Year')).toBeHidden()
    await chooseOption(page, 'Type', 'Expense')
    await dialog.getByLabel('Search').fill('coffee')

    expect(transactionRequests).toHaveLength(1)
    await dialog.getByRole('button', { name: 'Apply' }).click()

    await expect(page).toHaveURL('/transactions/list?month=2026-11&search=coffee&type=EXPENSE')
    await expect(page.getByText('coffee shop')).toBeVisible()
    await expect(page.getByText('fuel')).not.toBeVisible()
    await expect(page.getByText('1 transaction')).toBeVisible()
    expect(transactionRequests).toHaveLength(2)
    expect(transactionRequests[1]?.searchParams.get('month')).toBe('2026-11')
    expect(transactionRequests[1]?.searchParams.has('startDate')).toBe(false)
    expect(transactionRequests[1]?.searchParams.has('endDate')).toBe(false)
    expect(transactionRequests[1]?.searchParams.get('search')).toBe('coffee')
    expect(transactionRequests[1]?.searchParams.get('type')).toBe('EXPENSE')
})

test('keeps the active filter indicator synchronized with applied URL filters', async ({
    page,
}) => {
    await page.clock.install({ time: new Date(2026, 10, 30, 12) })
    await mockAuthenticatedSession(page)
    await setupTransactionApi(page)
    await login(page)
    await page.goto('/transactions/list?month=2026-11')

    const monthTrigger = page.locator('button[aria-label^="Open transaction filters:"]')
    await expect(monthTrigger).toHaveAttribute(
        'aria-label',
        'Open transaction filters: November 2026',
    )
    await expect(monthTrigger.getByText('1', { exact: true })).toHaveCount(0)

    await monthTrigger.focus()
    await page.keyboard.press('Enter')
    let dialog = page.getByRole('dialog', { name: 'Filters' })
    await expect(dialog).toBeVisible()
    await chooseOption(page, 'Type', 'Expense')
    await expect(monthTrigger).toHaveAttribute(
        'aria-label',
        'Open transaction filters: November 2026',
    )
    await dialog.getByRole('button', { name: 'Apply' }).click()
    await expect(page).toHaveURL('/transactions/list?month=2026-11&type=EXPENSE')
    await expect(monthTrigger).toHaveAttribute(
        'aria-label',
        'Open transaction filters: November 2026, 1 active filter',
    )
    await expect(monthTrigger).toContainText('1')

    await monthTrigger.click()
    dialog = page.getByRole('dialog', { name: 'Filters' })
    await chooseOption(page, 'Account', 'Checking')
    await dialog.getByRole('button', { name: 'Apply' }).click()
    await expect(page).toHaveURL('/transactions/list?month=2026-11&type=EXPENSE&accountId=checking')
    await expect(monthTrigger).toHaveAttribute(
        'aria-label',
        'Open transaction filters: November 2026, 2 active filters',
    )

    await page.getByLabel('Go to next month').click()
    await expect(page).toHaveURL('/transactions/list?month=2026-12&type=EXPENSE&accountId=checking')
    await expect(monthTrigger).toHaveAttribute(
        'aria-label',
        'Open transaction filters: December 2026, 2 active filters',
    )
    await page.reload()
    await expect(monthTrigger).toHaveAttribute(
        'aria-label',
        'Open transaction filters: December 2026, 2 active filters',
    )
    await page.goBack()
    await expect(page).toHaveURL('/transactions/list?month=2026-11&type=EXPENSE&accountId=checking')
    await expect(monthTrigger).toHaveAttribute(
        'aria-label',
        'Open transaction filters: November 2026, 2 active filters',
    )
    await page.goForward()
    await expect(monthTrigger).toHaveAttribute(
        'aria-label',
        'Open transaction filters: December 2026, 2 active filters',
    )

    await page
        .getByRole('navigation', { name: 'Transactions views' })
        .getByRole('link', { name: 'Overview' })
        .click()
    await expect(page).toHaveURL('/transactions?month=2026-12&type=EXPENSE&accountId=checking')
    await expect(monthTrigger).toHaveAttribute(
        'aria-label',
        'Open transaction filters: December 2026, 2 active filters',
    )
    await page
        .getByRole('navigation', { name: 'Transactions views' })
        .getByRole('link', { name: 'History' })
        .click()

    await monthTrigger.focus()
    await page.keyboard.press('Enter')
    dialog = page.getByRole('dialog', { name: 'Filters' })
    await dialog.getByRole('button', { name: 'Reset' }).click()
    await expect(dialog.getByRole('combobox', { name: 'Type' })).toHaveText('All')
    await expect(monthTrigger).toHaveAttribute(
        'aria-label',
        'Open transaction filters: December 2026, 2 active filters',
    )
    await page.keyboard.press('Escape')
    await expect(dialog).toHaveCount(0)
    await expect(monthTrigger).toHaveAttribute(
        'aria-label',
        'Open transaction filters: December 2026, 2 active filters',
    )

    await monthTrigger.click()
    dialog = page.getByRole('dialog', { name: 'Filters' })
    await dialog.getByRole('button', { name: 'Reset' }).click()
    await dialog.getByRole('button', { name: 'Apply' }).click()
    await expect(page).toHaveURL('/transactions/list?month=2026-12')
    await expect(monthTrigger).toHaveAttribute(
        'aria-label',
        'Open transaction filters: December 2026',
    )
    await expect(monthTrigger.getByText('1', { exact: true })).toHaveCount(0)
})

test('month navigation supports browser back and forward', async ({ page }) => {
    await mockAuthenticatedSession(page)
    await setupTransactionApi(page)
    await login(page)

    await page.goto('/transactions?month=2026-11&search=coffee&type=EXPENSE')
    await page.getByLabel('Go to next month').click()
    await expect(page).toHaveURL('/transactions?month=2026-12&search=coffee&type=EXPENSE')

    await page.goBack()
    await expect(page).toHaveURL('/transactions?month=2026-11&search=coffee&type=EXPENSE')
    await page.goForward()
    await expect(page).toHaveURL('/transactions?month=2026-12&search=coffee&type=EXPENSE')
})

test('creates and deletes an expense while keeping the account balance synchronized', async ({
    page,
}) => {
    await page.clock.install({ time: new Date(2026, 0, 15, 12) })
    await page.setViewportSize({ width: 390, height: 844 })
    await mockAuthenticatedSession(page)
    await setupTransactionApi(page)
    await login(page)

    await page.goto('/transactions/list?month=2026-01')
    await page.getByRole('heading', { name: 'Transactions', exact: true }).waitFor()
    await page.getByTestId('primary-action-button').click()
    const dialog = page.getByRole('dialog', { name: 'New Transaction' })
    await dialog.getByLabel('Amount').fill('75')
    await chooseOption(page, 'Account', 'Checking')
    await dialog.getByLabel('Merchant (optional)').fill('Coffee shop')
    await dialog.getByRole('button', { name: 'Save' }).click()

    await expect(page.getByText('Coffee shop')).toBeVisible()
    await page.goto('/dashboard?month=2026-01')
    await expect(page.getByText('Coffee shop')).toBeVisible()

    await page.goto('/accounts')
    await expect(page.locator('.text-3xl.font-semibold').filter({ hasText: /925/ })).toBeVisible()

    await page.goto('/transactions/list?month=2026-01')
    await page.getByRole('button', { name: /Coffee shop/ }).click()
    await page
        .getByRole('dialog', { name: 'Edit transaction' })
        .getByRole('button', { name: 'Delete transaction' })
        .click()
    await page.getByRole('alertdialog').getByRole('button', { name: 'Delete transaction' }).click()
    await expect(page.getByText('Coffee shop')).not.toBeVisible()

    await page.goto('/dashboard?month=2026-01')
    await expect(page.getByText('Coffee shop')).not.toBeVisible()

    await page.goto('/accounts')
    await expect(
        page.locator('.text-3xl.font-semibold').filter({ hasText: /1,000|1\s*000/ }),
    ).toBeVisible()
})

test('adds and edits recent transactions from Dashboard and refreshes financial totals', async ({
    page,
}) => {
    await page.clock.install({ time: new Date(2026, 0, 15, 12) })
    await page.setViewportSize({ width: 390, height: 844 })
    await mockAuthenticatedSession(page)
    const createdTransactions: Array<Omit<Transaction, 'id' | 'createdAt' | 'updatedAt'>> = []
    await setupTransactionApi(
        page,
        [
            createTransaction('dashboard-edit', {
                date: '2026-01-15',
                merchant: 'Original Dashboard purchase',
                amount: 25,
            }),
        ],
        { onCreateRequest: (body) => createdTransactions.push(body) },
    )
    await login(page)
    await page.goto('/dashboard?month=2026-01')

    await page.getByRole('button', { name: /Original Dashboard purchase/ }).click()
    const editDialog = page.getByRole('dialog', { name: 'Edit transaction' })
    const merchantField = editDialog.getByLabel('Merchant (optional)')
    await expect(merchantField).toHaveValue('Original Dashboard purchase')
    const amountField = editDialog.getByLabel('Amount')
    await amountField.click()
    await expect(amountField).toHaveValue('25')
    await amountField.fill('40')
    await merchantField.fill('Updated Dashboard purchase')
    await editDialog.getByRole('button', { name: 'Save' }).click()

    await expect(page.getByText('Updated Dashboard purchase')).toBeVisible()
    const totalBalance = page.getByText('Total current balance').locator('..')
    await expect(totalBalance).toContainText(/1.*460,00/)

    await page.getByTestId('primary-action-button').click()
    const createDialog = page.getByRole('dialog', { name: 'New Transaction' })
    await expect(createDialog).toBeVisible()
    const createAmountField = createDialog.getByLabel('Amount')
    await createAmountField.click()
    await expect(createAmountField).toHaveValue('0')
    await createAmountField.fill('75')
    await chooseOption(page, 'Account', 'Checking')
    await createDialog.getByLabel('Merchant (optional)').fill('New Dashboard purchase')
    await createDialog.getByRole('button', { name: 'Save' }).click()

    await expect(page.getByText('New Dashboard purchase')).toBeVisible()
    await expect(totalBalance).toContainText(/1.*385,00/)
    await expect.poll(() => createdTransactions.length).toBe(1)
    expect(createdTransactions[0]).toMatchObject({
        type: 'EXPENSE',
        amount: 75,
        merchant: 'New Dashboard purchase',
        accountId: 'checking',
    })
})

test('uses the renamed default account only for new income and expense transactions', async ({
    page,
}) => {
    await page.clock.install({ time: new Date(2026, 0, 15, 12) })
    await page.setViewportSize({ width: 390, height: 844 })
    const defaultAccount = createAccount('default-account', 'Household account', 1000, true)
    const ordinaryAccount = createAccount('travel-account', 'Travel account', 500)
    const submitted: Array<Omit<Transaction, 'id' | 'createdAt' | 'updatedAt'>> = []

    await mockAuthenticatedSession(page)
    await setupTransactionApi(
        page,
        [
            createTransaction('deleted-account-history', {
                merchant: 'Deleted account purchase',
                accountId: null,
            }),
        ],
        {
            accounts: [defaultAccount, ordinaryAccount],
            onCreateRequest: (body) => submitted.push(body),
        },
    )
    await login(page)
    await page.goto('/transactions/list?month=2026-01')

    await page.getByTestId('primary-action-button').click()
    const expenseDialog = page.getByRole('dialog', { name: 'New Transaction' })
    await expect(
        expenseDialog.getByRole('button', { name: 'Account: Household account' }),
    ).toBeVisible()
    await chooseOption(page, 'Account', 'Travel account')
    await expenseDialog.getByLabel('Amount').fill('25')
    await expenseDialog.getByRole('button', { name: 'Save' }).click()
    await expect.poll(() => submitted.length).toBe(1)
    expect(submitted[0]).toMatchObject({
        type: 'EXPENSE',
        accountId: ordinaryAccount.id,
    })

    await page.getByTestId('primary-action-button').click()
    const incomeDialog = page.getByRole('dialog', { name: 'New Transaction' })
    await expect(
        incomeDialog.getByRole('button', { name: 'Account: Household account' }),
    ).toBeVisible()
    await chooseOption(page, 'Type', 'Income')
    await incomeDialog.getByLabel('Amount').fill('50')
    await incomeDialog.getByRole('button', { name: 'Save' }).click()
    await expect.poll(() => submitted.length).toBe(2)
    expect(submitted[1]).toMatchObject({
        type: 'INCOME',
        accountId: defaultAccount.id,
    })

    await page.getByTestId('primary-action-button').click()
    const transferDialog = page.getByRole('dialog', { name: 'New Transaction' })
    await chooseOption(page, 'Type', 'Transfer')
    await expect(
        transferDialog.getByRole('button', { name: 'From account: Select account' }),
    ).toBeVisible()
    await expect(
        transferDialog.getByRole('button', { name: 'To account: Select account' }),
    ).toBeVisible()
    expect(submitted).toHaveLength(2)
    await transferDialog.getByRole('button', { name: 'Close transaction dialog' }).click()

    await page.getByRole('button', { name: /Deleted account purchase/ }).click()
    const historicalDialog = page.getByRole('dialog', { name: 'Edit transaction' })
    await expect(
        historicalDialog.getByRole('button', { name: 'Account: Deleted account' }),
    ).toBeVisible()
    await expect(
        historicalDialog.getByRole('button', { name: 'Account: Household account' }),
    ).toHaveCount(0)
})

test('shows validation feedback and keeps the transaction form usable', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await mockAuthenticatedSession(page)
    await setupTransactionApi(page)
    await login(page)

    await page.goto('/transactions/list?month=2026-01')
    await expect(page.getByRole('heading', { name: 'Transactions', exact: true })).toBeVisible()
    await page.getByTestId('primary-action-button').click()
    const dialog = page.getByRole('dialog', { name: 'New Transaction' })
    await dialog.getByRole('button', { name: 'Save' }).click()

    await expect(dialog.getByText('Amount must be greater than 0')).toBeVisible()
    await expect(dialog).toBeVisible()
})

test('shows an understandable API error without closing the transaction form', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await mockAuthenticatedSession(page)
    await setupTransactionApi(page, [], { failCreate: true })
    await login(page)

    await page.goto('/transactions/list?month=2026-01')
    await expect(page.getByRole('heading', { name: 'Transactions', exact: true })).toBeVisible()
    await page.getByTestId('primary-action-button').click()
    const dialog = page.getByRole('dialog', { name: 'New Transaction' })
    await dialog.getByLabel('Amount').fill('25')
    await chooseOption(page, 'Account', 'Checking')
    await dialog.getByLabel('Merchant (optional)').fill('Preserved purchase')
    await dialog.getByRole('button', { name: 'Save' }).click()

    await expect(dialog.getByRole('alert')).toBeVisible()
    await expect(dialog.getByRole('alert')).toContainText(/unable to save transaction/i)
    await expect(dialog).toBeVisible()
    await expect(dialog.getByLabel('Amount')).toHaveValue(/25/)
    await expect(dialog.getByLabel('Merchant (optional)')).toHaveValue('Preserved purchase')
    await expect(dialog.getByRole('button', { name: /Account: Checking/i })).toContainText(
        /checking/i,
    )
})

test('keeps the delete confirmation open and reports delete failures', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await mockAuthenticatedSession(page)
    await setupTransactionApi(page, [createTransaction('transaction-1')], { failDelete: true })
    await login(page)

    await page.goto('/transactions/list?month=2026-01')
    await page.getByRole('button', { name: /Test transaction/ }).click()
    await page
        .getByRole('dialog', { name: 'Edit transaction' })
        .getByRole('button', { name: 'Delete transaction' })
        .click()

    const confirmation = page.getByRole('alertdialog')
    const confirmButton = confirmation.getByRole('button', { name: 'Delete transaction' })
    await confirmButton.click()

    await expect(confirmation).toBeVisible()
    await expect(page.getByRole('alert')).toContainText('Unable to delete transaction')
    await expect(confirmButton).toBeEnabled()
})

test('keeps delete confirmation pending and prevents duplicate confirmation', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await mockAuthenticatedSession(page)
    let deleteRequestCount = 0
    let releaseDelete!: () => void
    const deletePending = new Promise<void>((resolve) => {
        releaseDelete = resolve
    })
    await setupTransactionApi(page, [createTransaction('transaction-1')], {
        deletePending,
        onDeleteRequest: () => {
            deleteRequestCount += 1
        },
    })
    await login(page)

    await page.goto('/transactions/list?month=2026-01')
    await page.getByRole('button', { name: /Test transaction/ }).click()
    await page
        .getByRole('dialog', { name: 'Edit transaction' })
        .getByRole('button', { name: 'Delete transaction' })
        .click()
    const confirmation = page.getByRole('alertdialog')
    const confirmButton = confirmation.getByRole('button', { name: 'Delete transaction' })
    await confirmButton.click()

    const pendingButton = confirmation.getByRole('button', { name: 'Deleting...' })
    await expect(pendingButton).toBeDisabled()
    await expect(confirmation.getByRole('button', { name: 'Cancel' })).toBeDisabled()
    await page.keyboard.press('Escape')
    await expect(confirmation).toBeVisible()
    await page.mouse.click(5, 5)
    await expect(confirmation).toBeVisible()
    await expect(confirmation).toHaveCSS('opacity', '1')
    await expect(pendingButton.click({ timeout: 1000 })).rejects.toThrow()
    await expect.poll(() => deleteRequestCount).toBe(1)

    releaseDelete()
    await expect(confirmation).not.toBeVisible()
    expect(deleteRequestCount).toBe(1)
})

test('creates a transfer and synchronizes both account balances', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await mockAuthenticatedSession(page)
    await setupTransactionApi(page)
    await login(page)

    await page.goto('/transactions/list?month=2026-01')
    await page.getByTestId('primary-action-button').click()
    const dialog = page.getByRole('dialog', { name: 'New Transaction' })
    await chooseOption(page, 'Type', 'Transfer')
    await dialog.getByLabel('Amount').fill('100')
    await chooseOption(page, 'From account', 'Checking')
    await chooseOption(page, 'To account', 'Savings')
    await dialog.getByRole('button', { name: 'Save' }).click()

    await expect(
        page
            .getByRole('list', { name: 'Transactions', exact: true })
            .getByText('TRANSFER', { exact: true }),
    ).toBeVisible()
    await page.goto('/accounts')
    await expect(page.locator('.text-3xl.font-semibold').filter({ hasText: /900/ })).toBeVisible()
    await expect(page.locator('.text-3xl.font-semibold').filter({ hasText: /600/ })).toBeVisible()
})

test('moves a transaction from May to June through the edit workflow', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await mockAuthenticatedSession(page)
    await setupTransactionApi(page, [
        createTransaction('month-transaction', { date: '2026-05-31', merchant: 'May expense' }),
    ])
    await login(page)

    await page.goto('/transactions/list?month=2026-05')
    await expect(page.getByText('May expense')).toBeVisible()
    await page.getByRole('button', { name: /May expense/ }).click()
    const dialog = page.getByRole('dialog', { name: 'Edit transaction' })
    await selectDate(page, dialog, '2026-06-01')
    await dialog.getByRole('button', { name: 'Save' }).click()

    await expect(page.getByText('May expense')).not.toBeVisible()
    await page.goto('/transactions/list?month=2026-06')
    await expect(page.getByText('May expense')).toBeVisible()
})

test('keeps long transaction content and the dialog within supported viewports', async ({
    page,
}) => {
    const longMerchant = 'MerchantName'.repeat(10)
    await mockAuthenticatedSession(page)
    await setupTransactionApi(page, [createTransaction('long-label', { merchant: longMerchant })], {
        checkingAccountName: 'Household chequing account for everyday and recurring expenses',
    })
    await login(page)

    await page.goto('/transactions/list?month=2026-01')
    await expect(page.getByText(longMerchant)).toBeVisible()

    for (const width of [320, 430, 768, 1280]) {
        await page.setViewportSize({ width, height: 844 })
        await expect
            .poll(() => page.evaluate(() => document.documentElement.scrollWidth))
            .toBeLessThanOrEqual(width)

        await expect(page.getByRole('list', { name: 'Transactions', exact: true })).toBeVisible()
        const itemBox = await page
            .getByText(longMerchant)
            .locator('xpath=ancestor::li[1]')
            .boundingBox()
        expect(itemBox).not.toBeNull()
        expect(itemBox?.width).toBeLessThanOrEqual(width)

        await page.getByRole('button', { name: 'Add transaction' }).click()
        const dialog = page.getByRole('dialog', { name: 'New Transaction' })
        const dialogBox = await dialog.boundingBox()
        expect(dialogBox).not.toBeNull()
        expect(dialogBox?.x).toBeGreaterThanOrEqual(0)
        expect((dialogBox?.x ?? 0) + (dialogBox?.width ?? 0)).toBeLessThanOrEqual(width)
        const handle = dialog.locator('[data-drawer-handle]')
        if (width >= 1024) {
            await expect(handle).toBeVisible()
            expect(
                Math.abs((dialogBox?.x ?? 0) + (dialogBox?.width ?? 0) / 2 - width / 2),
            ).toBeLessThan(1)
        } else {
            await expect(handle).toBeVisible()
        }
        await dialog.getByRole('button', { name: 'Close transaction dialog' }).click()
    }
})
