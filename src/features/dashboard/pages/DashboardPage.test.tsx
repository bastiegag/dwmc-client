import { useQueryClient } from '@tanstack/react-query'

import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { dashboardQueryKeys } from '@/features/dashboard/hooks/use-monthly-summary'
import { DashboardPage } from '@/features/dashboard/pages/DashboardPage'
import type { MonthlySummary } from '@/features/dashboard/types/summary.types'
import { useCreateTransaction } from '@/features/transactions'

import { PrimaryActionButton } from '@/shared/primary-action'
import {
    createAccount,
    createBudget,
    createSectionWithCategories,
    createTransaction,
} from '@/test/fixtures/domain'
import { server } from '@/test/mocks/server'
import { MonthLocationProbe, render } from '@/test/utils/render'

const summaryWithUnlistedRecentCategory: MonthlySummary = {
    month: '2026-06',
    period: {
        startDate: '2026-06-01',
        endDate: '2026-06-30',
    },
    totals: {
        incomeTotal: 0,
        expenseTotal: 25,
        transferTotal: 0,
        netTotal: -25,
        transactionCount: 1,
    },
    topExpenseCategories: [],
    topIncomeCategories: [],
    accountBreakdown: [],
    recentTransactions: [
        {
            id: 'tx-unlisted-category',
            type: 'EXPENSE',
            amount: 25,
            date: '2026-06-30',
            merchant: 'Recent expense',
            note: null,
            accountId: null,
            categoryId: 'unlisted-category',
            category: {
                id: 'unlisted-category',
                name: 'Other',
                icon: 'shopping-bag',
                sectionId: 's1',
            },
        },
    ],
}

const RefreshDashboardSummary = () => {
    const queryClient = useQueryClient()

    return (
        <button
            type="button"
            onClick={() => void queryClient.invalidateQueries({ queryKey: dashboardQueryKeys.all })}
        >
            Refresh dashboard summary
        </button>
    )
}

const TriggerTransactionMutation = () => {
    const mutation = useCreateTransaction()

    return (
        <button
            type="button"
            onClick={() =>
                mutation.mutate({
                    type: 'EXPENSE',
                    amount: 1,
                    date: '2026-06-15',
                    accountId: 'a1',
                })
            }
        >
            Trigger transaction mutation
        </button>
    )
}

describe('DashboardPage', () => {
    beforeEach(() => {
        // Ensure apiClient uses the test API URL that MSW uses
        vi.stubEnv('VITE_API_URL', 'http://localhost:8787')
    })

    afterEach(() => {
        vi.useRealTimers()
    })

    it('renders the Dashboard heading and monthly activity loading state', () => {
        render(<DashboardPage />)
        expect(screen.getByRole('heading', { name: /dashboard/i, level: 1 })).toBeInTheDocument()
        expect(screen.getByText('Loading monthly activity')).toBeInTheDocument()
    })

    it('defaults Dashboard-created transactions to today, not a historical URL month', async () => {
        vi.useFakeTimers({ toFake: ['Date'] })
        vi.setSystemTime(new Date(2026, 10, 30, 12))
        const user = userEvent.setup()

        render(
            <>
                <DashboardPage />
                <PrimaryActionButton />
            </>,
            { initialEntries: ['/dashboard?month=2026-05'] },
        )

        await user.click(await screen.findByTestId('primary-action-button'))
        expect(screen.getByLabelText(/Date/)).toHaveTextContent('Mon, Nov 30')
    })

    it('shows current balances, monthly cash flow, and recent transactions', async () => {
        vi.useFakeTimers({ toFake: ['Date'] })
        vi.setSystemTime(new Date(2026, 5, 15, 12))
        render(<DashboardPage />, { initialEntries: ['/dashboard?month=2026-06'] })
        expect(await screen.findByText(/1\s*500,00\s*\$/)).toBeInTheDocument()
        expect(screen.getByText('Monday, June 15, 2026')).toBeInTheDocument()
        expect(screen.getByText('Monday, June 15, 2026').closest('p')).toHaveClass('text-center')
        expect(screen.getByText('Total current balance')).toBeInTheDocument()
        expect(screen.getByText('Income this month')).toBeInTheDocument()
        expect(screen.getByText('Expenses this month')).toBeInTheDocument()
        expect(screen.getByText('Net cash flow this month')).toBeInTheDocument()
        expect(screen.getByText('Income this month').parentElement).toHaveTextContent(
            /5\s*000,00\s*\$/,
        )
        expect(screen.getByText('Expenses this month').parentElement).toHaveTextContent(
            /3\s*200,00\s*\$/,
        )
        expect(screen.getByText('Net cash flow this month').parentElement).toHaveTextContent(
            /1\s*800,00\s*\$/,
        )
        expect(screen.getByRole('heading', { name: 'Monthly budget' })).toBeInTheDocument()
        expect(screen.getByRole('heading', { name: 'Accounts' })).toBeInTheDocument()
        expect(screen.getByRole('heading', { name: 'Savings goals' })).toBeInTheDocument()
        expect(screen.getByText('Grocery Store')).toBeInTheDocument()
        expect(screen.getByRole('link', { name: /view all transactions/i })).toHaveAttribute(
            'href',
            '/transactions/list?month=2026-06',
        )
    })

    it('loads the three Dashboard sources and does not request transaction options while the dialog is closed', async () => {
        vi.useFakeTimers({ toFake: ['Date'] })
        vi.setSystemTime(new Date(2026, 5, 15, 12))
        let accountRequests = 0
        let budgetRequests = 0
        let budgetSectionRequests = 0
        let sectionRequests = 0
        let requestedBudgetMonth: string | null = null
        server.use(
            http.get('http://localhost:8787/accounts*', () => {
                accountRequests += 1
                return HttpResponse.json({ data: [] })
            }),
            http.get('http://localhost:8787/budgets*', ({ request }) => {
                budgetRequests += 1
                requestedBudgetMonth = new URL(request.url).searchParams.get('month')
                return HttpResponse.json({ data: [] })
            }),
            http.get('http://localhost:8787/budget-sections*', () => {
                budgetSectionRequests += 1
                return HttpResponse.json({ data: [], nextCursor: null })
            }),
            http.get('http://localhost:8787/sections*', () => {
                sectionRequests += 1
                return HttpResponse.json({ data: [], nextCursor: null })
            }),
        )

        render(<DashboardPage />, { initialEntries: ['/dashboard?month=2026-06'] })

        expect(await screen.findByText('Grocery Store')).toBeInTheDocument()
        await waitFor(() => {
            expect(accountRequests).toBe(1)
            expect(budgetRequests).toBe(1)
        })
        expect(screen.getByRole('img', { name: 'expense transaction' })).toHaveClass(
            'bg-destructive',
        )
        expect(requestedBudgetMonth).toBe('2026-06')
        expect(budgetSectionRequests).toBe(0)
        expect(sectionRequests).toBe(0)
        expect(screen.queryByText('Loading transaction options...')).not.toBeInTheDocument()
        expect(screen.queryByText(/Could not load accounts/)).not.toBeInTheDocument()
    })

    it('loads section colors only when a recent category is missing from summary metadata', async () => {
        let accountRequests = 0
        let sectionRequests = 0
        let sectionSearchParams: URLSearchParams | undefined
        let finishSectionResponse: (() => void) | undefined
        const sectionResponseWait = new Promise<void>((resolve) => {
            finishSectionResponse = resolve
        })

        server.use(
            http.get('http://localhost:8787/summary/monthly*', () =>
                HttpResponse.json({ data: summaryWithUnlistedRecentCategory }),
            ),
            http.get('http://localhost:8787/accounts*', () => {
                accountRequests += 1
                return HttpResponse.json({ data: [] })
            }),
            http.get('http://localhost:8787/sections*', async ({ request }) => {
                sectionRequests += 1
                sectionSearchParams = new URL(request.url).searchParams
                await sectionResponseWait
                return HttpResponse.json({
                    data: [createSectionWithCategories([], { id: 's1', color: 'warning' })],
                    nextCursor: null,
                })
            }),
        )

        render(<DashboardPage />, { initialEntries: ['/dashboard?month=2026-06'] })

        const transactionBadge = await screen.findByRole('img', { name: 'expense transaction' })
        expect(transactionBadge).toHaveClass('bg-muted')
        expect(screen.queryByText('Loading transaction options...')).not.toBeInTheDocument()
        expect(sectionRequests).toBe(1)
        expect(accountRequests).toBe(1)
        expect(sectionSearchParams?.get('includeCategories')).toBe('true')
        expect(sectionSearchParams?.has('enabled')).toBe(false)

        finishSectionResponse?.()
        await waitFor(() => expect(transactionBadge).toHaveClass('bg-warning'))
    })

    it('retries a section-color lookup when recent category metadata is incomplete', async () => {
        const user = userEvent.setup()
        let sectionRequests = 0
        server.use(
            http.get('http://localhost:8787/summary/monthly*', () =>
                HttpResponse.json({ data: summaryWithUnlistedRecentCategory }),
            ),
            http.get('http://localhost:8787/sections*', () => {
                sectionRequests += 1
                if (sectionRequests === 1) {
                    return HttpResponse.json(
                        { error: { message: 'Sections unavailable' } },
                        { status: 500 },
                    )
                }
                return HttpResponse.json({
                    data: [createSectionWithCategories([], { id: 's1', color: 'warning' })],
                    nextCursor: null,
                })
            }),
        )

        render(<DashboardPage />, { initialEntries: ['/dashboard?month=2026-06'] })

        expect(await screen.findByText('Could not load category colors')).toBeInTheDocument()
        await user.click(screen.getByRole('button', { name: 'Retry categories' }))
        await waitFor(() =>
            expect(screen.getByRole('img', { name: 'expense transaction' })).toHaveClass(
                'bg-warning',
            ),
        )
        expect(sectionRequests).toBe(2)
    })

    it('shows the empty state for a month with no activity', async () => {
        vi.useFakeTimers({ toFake: ['Date'] })
        vi.setSystemTime(new Date(2026, 1, 15, 12))
        render(<DashboardPage />, { initialEntries: ['/dashboard?month=2026-02'] })

        expect(await screen.findByText('No recent transactions.')).toBeInTheDocument()
        expect(screen.getByText('Total current balance')).toBeInTheDocument()
        expect(screen.getByText('Income this month')).toBeInTheDocument()
        expect(await screen.findByText(/1\s*500,00\s*\$/)).toBeInTheDocument()
        expect(screen.getByText('Income this month').parentElement).toHaveTextContent(/0,00\s*\$/)
    })

    it('shows an error state when the summary request fails and retries successfully', async () => {
        const user = userEvent.setup()
        server.use(
            http.get('http://localhost:8787/summary/monthly*', () =>
                HttpResponse.json(
                    { error: { code: 'INTERNAL_SERVER_ERROR', message: 'Summary unavailable' } },
                    { status: 500 },
                ),
            ),
        )

        render(<DashboardPage />)

        expect(await screen.findByText('Summary unavailable')).toBeInTheDocument()
        server.resetHandlers()
        await user.click(screen.getByRole('button', { name: 'Retry' }))
        expect(await screen.findByText('Income this month')).toBeInTheDocument()
    })

    it('keeps account and monthly summary sections available when budgets fail', async () => {
        const user = userEvent.setup()
        vi.useFakeTimers({ toFake: ['Date'] })
        vi.setSystemTime(new Date(2026, 5, 15, 12))
        let budgetRequests = 0
        server.use(
            http.get('http://localhost:8787/budgets*', () => {
                budgetRequests += 1
                if (budgetRequests === 1) {
                    return HttpResponse.json(
                        { error: { message: 'Budgets unavailable' } },
                        { status: 500 },
                    )
                }
                return HttpResponse.json({
                    data: [
                        createBudget({
                            amount: 100,
                            spent: 80,
                            remaining: 20,
                            isOverBudget: false,
                        }),
                    ],
                })
            }),
        )

        render(<DashboardPage />, { initialEntries: ['/dashboard?month=2026-06'] })

        expect(await screen.findByText('Budgets unavailable')).toBeInTheDocument()
        expect(screen.getByText('Grocery Store')).toBeInTheDocument()
        expect(await screen.findByText(/1\s*500,00\s*\$/)).toBeInTheDocument()
        await user.click(screen.getByRole('button', { name: 'Retry budgets' }))

        expect(await screen.findByText('Total planned')).toBeInTheDocument()
        expect(screen.getByText('Grocery Store')).toBeInTheDocument()
        expect(budgetRequests).toBe(2)
    })

    it('announces transaction option loading inside the open transaction dialog', async () => {
        const user = userEvent.setup()
        let finishAccountsResponse: () => void = () => {}
        const accountsResponse = new Promise<void>((resolve) => {
            finishAccountsResponse = resolve
        })
        server.use(
            http.get('http://localhost:8787/accounts*', async () => {
                await accountsResponse
                return HttpResponse.json({ data: [] })
            }),
        )

        render(
            <>
                <DashboardPage />
                <PrimaryActionButton />
            </>,
        )

        await user.click(await screen.findByTestId('primary-action-button'))
        expect(await screen.findByText('Loading transaction options...')).toBeInTheDocument()
        expect(screen.getByRole('combobox', { name: 'Account' })).toBeDisabled()

        finishAccountsResponse()
        await waitFor(() =>
            expect(screen.queryByText('Loading transaction options...')).not.toBeInTheDocument(),
        )
    })

    it('shows and retries account-option errors from the transaction dialog', async () => {
        const user = userEvent.setup()
        let requestCount = 0
        server.use(
            http.get('http://localhost:8787/accounts*', () => {
                requestCount += 1
                if (requestCount === 1) {
                    return HttpResponse.json(
                        { error: { message: 'Accounts unavailable' } },
                        { status: 500 },
                    )
                }
                return HttpResponse.json({ data: [] })
            }),
        )

        render(
            <>
                <DashboardPage />
                <PrimaryActionButton />
            </>,
        )

        expect(await screen.findByText('Grocery Store')).toBeInTheDocument()
        expect(requestCount).toBe(1)
        await user.click(await screen.findByTestId('primary-action-button'))
        const dialog = screen.getByRole('dialog', { name: 'New Transaction' })
        expect(await within(dialog).findByText('Accounts unavailable')).toBeInTheDocument()

        await user.click(within(dialog).getByRole('button', { name: 'Retry accounts' }))
        await waitFor(() =>
            expect(screen.queryByText('Accounts unavailable')).not.toBeInTheDocument(),
        )
        expect(requestCount).toBe(2)
    })

    it('re-enables account options after a transaction mutation while the dialog is closed', async () => {
        const user = userEvent.setup()
        let accountRequests = 0
        let transactionCreates = 0
        server.use(
            http.get('http://localhost:8787/accounts*', () => {
                accountRequests += 1
                return HttpResponse.json({ data: [createAccount()] })
            }),
            http.post('http://localhost:8787/transactions', () => {
                transactionCreates += 1
                return HttpResponse.json({ data: createTransaction() }, { status: 201 })
            }),
        )

        render(
            <>
                <DashboardPage />
                <PrimaryActionButton />
                <TriggerTransactionMutation />
            </>,
        )

        expect(await screen.findByText('Grocery Store')).toBeInTheDocument()
        await waitFor(() => expect(accountRequests).toBe(1))

        await user.click(screen.getByTestId('primary-action-button'))
        expect(await screen.findByRole('combobox', { name: 'Account' })).toBeEnabled()
        expect(accountRequests).toBe(1)

        await user.click(screen.getByRole('button', { name: 'Close transaction dialog' }))
        await user.click(screen.getByRole('button', { name: 'Trigger transaction mutation' }))
        await waitFor(() => expect(transactionCreates).toBe(1))
        await waitFor(() => expect(accountRequests).toBeGreaterThan(1))

        const requestsAfterMutation = accountRequests
        await user.click(screen.getByTestId('primary-action-button'))
        expect(await screen.findByRole('combobox', { name: 'Account' })).toBeEnabled()
        expect(accountRequests).toBe(requestsAfterMutation)
    })

    it('keeps visible summary data when a background refresh fails', async () => {
        const user = userEvent.setup()
        vi.useFakeTimers({ toFake: ['Date'] })
        vi.setSystemTime(new Date(2026, 5, 15, 12))
        render(
            <>
                <DashboardPage />
                <RefreshDashboardSummary />
            </>,
            { initialEntries: ['/dashboard?month=2026-06'] },
        )

        expect(await screen.findByText('Net cash flow this month')).toBeInTheDocument()

        server.use(
            http.get('http://localhost:8787/summary/monthly*', () =>
                HttpResponse.json(
                    { error: { code: 'INTERNAL_SERVER_ERROR', message: 'Summary unavailable' } },
                    { status: 500 },
                ),
            ),
        )
        await user.click(screen.getByRole('button', { name: 'Refresh dashboard summary' }))

        expect(await screen.findByText('Summary unavailable')).toBeInTheDocument()
        expect(screen.getByText('Income this month')).toBeInTheDocument()
        expect(screen.getByText('Net cash flow this month')).toBeInTheDocument()
        expect(screen.getByText('Monthly activity may be out of date')).toBeInTheDocument()
    })

    it('uses the current month, ignores stale month parameters, and preserves other URL state', async () => {
        vi.useFakeTimers({ toFake: ['Date'] })
        vi.setSystemTime(new Date(2026, 10, 30, 12))
        let requestedMonth: string | null = null
        let requestedRecentLimit: string | null = null
        server.use(
            http.get('http://localhost:8787/summary/monthly*', ({ request }) => {
                const searchParams = new URL(request.url).searchParams
                requestedMonth = searchParams.get('month')
                requestedRecentLimit = searchParams.get('recentLimit')
                return HttpResponse.json({
                    data: {
                        month: requestedMonth,
                        period: {
                            startDate: '2026-11-01T00:00:00.000Z',
                            endDate: '2026-12-01T00:00:00.000Z',
                        },
                        totals: {
                            incomeTotal: 0,
                            expenseTotal: 0,
                            transferTotal: 0,
                            netTotal: 0,
                            transactionCount: 0,
                        },
                        topExpenseCategories: [],
                        topIncomeCategories: [],
                        accountBreakdown: [],
                        recentTransactions: [],
                    },
                })
            }),
        )

        render(
            <>
                <DashboardPage />
                <MonthLocationProbe />
            </>,
            { initialEntries: ['/dashboard?month=2026-05&campaign=summer'] },
        )

        expect(await screen.findByText('No recent transactions.')).toBeInTheDocument()
        await waitFor(() => {
            expect(requestedMonth).toBe('2026-11')
            expect(requestedRecentLimit).toBe('5')
        })
        expect(screen.getByTestId('location-probe')).toHaveTextContent('/dashboard?campaign=summer')
    })

    it('refreshes the summary for the new current month after focus', async () => {
        vi.useFakeTimers({ toFake: ['Date'] })
        vi.setSystemTime(new Date(2026, 9, 31, 23, 59, 59))
        const requestedMonths: string[] = []
        server.use(
            http.get('http://localhost:8787/summary/monthly*', ({ request }) => {
                const month = new URL(request.url).searchParams.get('month') ?? ''
                requestedMonths.push(month)
                return HttpResponse.json({
                    data: {
                        month,
                        period: {
                            startDate: `${month}-01T00:00:00.000Z`,
                            endDate: `${month}-30T00:00:00.000Z`,
                        },
                        totals: {
                            incomeTotal: 0,
                            expenseTotal: 0,
                            transferTotal: 0,
                            netTotal: 0,
                            transactionCount: 0,
                        },
                        topExpenseCategories: [],
                        topIncomeCategories: [],
                        accountBreakdown: [],
                        recentTransactions: [],
                    },
                })
            }),
        )

        render(<DashboardPage />)
        await waitFor(() => expect(requestedMonths).toContain('2026-10'))

        vi.setSystemTime(new Date(2026, 10, 1, 0, 0, 5))
        window.dispatchEvent(new Event('focus'))

        await waitFor(() => expect(requestedMonths).toContain('2026-11'))
    })

    it('loads the complete transaction before opening its dashboard edit form', async () => {
        const user = userEvent.setup()
        let releaseDetail: (() => void) | undefined
        let requestCount = 0
        let accountOptionRequests = 0
        let sectionOptionRequests = 0
        const detailWait = new Promise<void>((resolve) => {
            releaseDetail = resolve
        })
        server.use(
            http.get('http://localhost:8787/accounts*', () => {
                accountOptionRequests += 1
                return HttpResponse.json({ data: [createAccount()] })
            }),
            http.get('http://localhost:8787/sections*', () => {
                sectionOptionRequests += 1
                return HttpResponse.json({
                    data: [createSectionWithCategories()],
                    nextCursor: null,
                })
            }),
            http.get('http://localhost:8787/transactions/tx1', async () => {
                requestCount += 1
                await detailWait
                return HttpResponse.json({
                    data: createTransaction({
                        id: 'tx1',
                        merchant: 'Complete transaction detail',
                        note: 'Full note',
                    }),
                })
            }),
        )

        render(<DashboardPage />, { initialEntries: ['/dashboard?month=2026-06'] })
        expect(await screen.findByText('Grocery Store')).toBeInTheDocument()
        expect(accountOptionRequests).toBe(1)
        expect(sectionOptionRequests).toBe(0)
        await user.click(await screen.findByRole('button', { name: /Grocery Store/ }))

        expect(await screen.findByText('Loading transaction details')).toBeInTheDocument()
        await waitFor(() => {
            expect(accountOptionRequests).toBe(1)
            expect(sectionOptionRequests).toBe(1)
        })
        expect(screen.queryByLabelText('Merchant (optional)')).not.toBeInTheDocument()
        expect(requestCount).toBe(1)

        releaseDetail?.()
        expect(await screen.findByLabelText('Merchant (optional)')).toHaveValue(
            'Complete transaction detail',
        )
        expect(screen.getByLabelText('Note (optional)')).toHaveValue('Full note')
    })

    it('provides a retry path when dashboard transaction details fail to load', async () => {
        const user = userEvent.setup()
        let requestCount = 0
        server.use(
            http.get('http://localhost:8787/transactions/tx1', () => {
                requestCount += 1
                if (requestCount === 1) {
                    return HttpResponse.json(
                        { error: { message: 'Transaction details unavailable' } },
                        { status: 500 },
                    )
                }
                return HttpResponse.json({
                    data: createTransaction({ id: 'tx1', merchant: 'Loaded after retry' }),
                })
            }),
        )

        render(<DashboardPage />, { initialEntries: ['/dashboard?month=2026-06'] })
        await user.click(await screen.findByRole('button', { name: /Grocery Store/ }))

        expect(await screen.findByText('Transaction details unavailable')).toBeInTheDocument()
        await user.click(screen.getByRole('button', { name: 'Retry' }))
        expect(await screen.findByLabelText('Merchant (optional)')).toHaveValue(
            'Loaded after retry',
        )
        expect(requestCount).toBe(2)
    })
})
