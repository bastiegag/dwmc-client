import { Route, Routes, useLocation } from 'react-router-dom'
import { useQueryClient } from '@tanstack/react-query'

import { waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { format } from 'date-fns'
import { enCA } from 'date-fns/locale'
import { http, HttpResponse } from 'msw'
import type { ReactNode } from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { transactionQueryKeys } from '@/features/transactions/hooks/use-transactions'
import { TransactionsLayout } from '@/features/transactions/layouts/TransactionsLayout'
import { TransactionsOverviewPage } from '@/features/transactions/pages/TransactionsOverviewPage'
import { TransactionsPage } from '@/features/transactions/pages/TransactionsPage'

import { formatCurrency } from '@/lib/format-currency'
import { formatLocalDate } from '@/shared/date'
import { PrimaryActionButton } from '@/shared/primary-action'
import { createTransaction, createTransactionOverview } from '@/test/fixtures/domain'
import { server } from '@/test/mocks/server'
import { render, screen, within } from '@/test/utils/render'

const normalizeCurrency = (value: string) => value.replace(/\u00a0/g, ' ')
const getOverviewTotals = () => within(screen.getByLabelText('Monthly financial totals'))

const LocationProbe = () => {
    const location = useLocation()
    return <output data-testid="location-probe">{location.pathname + location.search}</output>
}

const RefreshTransactions = () => {
    const queryClient = useQueryClient()

    return (
        <button
            type="button"
            onClick={() =>
                void queryClient.invalidateQueries({ queryKey: transactionQueryKeys.lists() })
            }
        >
            Refresh transactions
        </button>
    )
}

const RefreshOverview = () => {
    const queryClient = useQueryClient()

    return (
        <button
            type="button"
            onClick={() =>
                void queryClient.invalidateQueries({ queryKey: transactionQueryKeys.overviews() })
            }
        >
            Refresh overview
        </button>
    )
}

const createEmptyOverview = (month: string) => {
    const [year, monthNumber] = month.split('-').map(Number)
    const daysInMonth = new Date(Date.UTC(year ?? 2026, monthNumber ?? 1, 0)).getUTCDate()
    return createTransactionOverview({
        month,
        totals: {
            incomeTotal: 0,
            expenseTotal: 0,
            transferTotal: 0,
            netTotal: 0,
            transactionCount: 0,
        },
        counts: { income: 0, expense: 0, transfer: 0 },
        dailyCashFlow: Array.from({ length: daysInMonth }, (_, index) => ({
            date: `${month}-${String(index + 1).padStart(2, '0')}`,
            incomeTotal: 0,
            expenseTotal: 0,
            transferTotal: 0,
            netTotal: 0,
        })),
        expenseBreakdown: [],
    })
}

const renderTransactionsPage = (children: ReactNode = null, initialEntry = '/transactions/list') =>
    render(
        <>
            <Routes>
                <Route path="/transactions" element={<TransactionsLayout />}>
                    <Route index element={<TransactionsOverviewPage />} />
                    <Route path="list" element={<TransactionsPage />} />
                </Route>
            </Routes>
            {children}
            <LocationProbe />
        </>,
        { initialEntries: [initialEntry] },
    )

describe('TransactionsPage', () => {
    beforeEach(() => {
        vi.stubEnv('VITE_API_URL', 'http://localhost:8787')
        localStorage.clear()
    })

    it('opens a new transaction with the selected historical month date', async () => {
        const user = userEvent.setup()
        renderTransactionsPage(<PrimaryActionButton />, '/transactions/list?month=2026-05')

        await user.click(screen.getByTestId('primary-action-button'))

        expect(screen.getByLabelText(/Date/)).toHaveTextContent('May 1')
    })

    it('defaults a new transaction to today for the current month', async () => {
        const user = userEvent.setup()
        const today = formatLocalDate()
        const currentMonth = today.slice(0, 7)

        renderTransactionsPage(<PrimaryActionButton />, `/transactions/list?month=${currentMonth}`)

        await user.click(screen.getByTestId('primary-action-button'))

        const [year, month, day] = today.split('-').map(Number)
        const visibleDate = format(new Date(year, month - 1, day), 'EEE, MMM d', { locale: enCA })
        expect(screen.getByLabelText(/Date/)).toHaveTextContent(visibleDate)
    })

    it('shows an initial loading status before transactions are available', async () => {
        renderTransactionsPage()

        expect(screen.getByRole('heading', { name: 'Transactions' })).toHaveClass('sr-only')
        expect(screen.getByText('Loading transactions')).toBeInTheDocument()
        expect(await screen.findByText('No transactions found')).toBeInTheDocument()
    })

    it('retries a failed transactions request', async () => {
        const user = userEvent.setup()
        let requestCount = 0
        server.use(
            http.get('http://localhost:8787/transactions*', () => {
                requestCount += 1
                if (requestCount === 1) {
                    return HttpResponse.json(
                        { error: { message: 'Transactions unavailable' } },
                        { status: 500 },
                    )
                }
                return HttpResponse.json({ data: [], meta: { page: 1, total: 0, totalPages: 0 } })
            }),
        )

        renderTransactionsPage()

        expect(await screen.findByText('Transactions unavailable')).toBeInTheDocument()
        expect(screen.getByRole('alert')).toHaveTextContent('Could not load transactions')
        expect(screen.getByText('Transaction count unavailable')).toBeInTheDocument()
        expect(screen.queryByText('Retry transaction count')).not.toBeInTheDocument()
        expect(screen.queryByText('No transactions found')).not.toBeInTheDocument()
        await user.click(screen.getByRole('button', { name: /^Retry$/ }))

        expect(await screen.findByText('No transactions found')).toBeInTheDocument()
        expect(screen.getByText('0 transactions')).toBeInTheDocument()
        expect(requestCount).toBe(2)
    })

    it('reports and retries failed account options used by filters and transaction forms', async () => {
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

        renderTransactionsPage()

        expect(await screen.findByText('Accounts unavailable')).toBeInTheDocument()
        expect(screen.getByRole('alert')).toHaveTextContent('Could not load accounts')
        await user.click(screen.getByRole('button', { name: 'Retry accounts' }))

        await waitFor(() => {
            expect(screen.queryByText('Accounts unavailable')).not.toBeInTheDocument()
            expect(requestCount).toBe(2)
        })
    })

    it('keeps cached results and pagination during a failed background refresh and retry', async () => {
        const user = userEvent.setup()
        const transaction = createTransaction({
            id: 'cached-transaction',
            merchant: 'Cached transaction',
        })
        let finishRetry: (() => void) | undefined
        const retryGate = new Promise<void>((resolve) => {
            finishRetry = resolve
        })
        let requestCount = 0
        server.use(
            http.get('http://localhost:8787/transactions*', async () => {
                requestCount += 1
                if (requestCount === 2) {
                    return HttpResponse.json(
                        { error: { message: 'Transactions refresh failed' } },
                        { status: 500 },
                    )
                }
                if (requestCount === 3) {
                    await retryGate
                }
                return HttpResponse.json({
                    data: [transaction],
                    meta: { page: 1, total: 30, totalPages: 2 },
                })
            }),
        )

        renderTransactionsPage(<RefreshTransactions />, '/transactions/list?month=2026-06')

        expect(await screen.findByText('Cached transaction')).toBeInTheDocument()
        await user.click(screen.getByRole('button', { name: 'Refresh transactions' }))

        expect(await screen.findByText('Transactions refresh failed')).toBeInTheDocument()
        expect(screen.getByText('Transaction list refresh failed')).toBeInTheDocument()
        expect(
            screen
                .getAllByRole('status')
                .some((status) => status.textContent?.includes('Transaction list refresh failed')),
        ).toBe(true)
        expect(screen.queryByRole('alert')).not.toBeInTheDocument()
        expect(screen.getByText('Cached transaction')).toBeInTheDocument()
        expect(
            screen.getByRole('navigation', { name: 'Transaction pagination' }),
        ).toHaveTextContent('Page 1 of 2 (30 transactions)')

        const retryButton = screen.getByRole('button', { name: 'Retry' })
        await user.click(retryButton)
        await waitFor(() => expect(requestCount).toBe(3))
        await waitFor(() => expect(retryButton).toBeDisabled())
        expect(screen.getByText('Cached transaction')).toBeInTheDocument()
        expect(
            screen.getByRole('navigation', { name: 'Transaction pagination' }),
        ).toBeInTheDocument()

        finishRetry?.()
        await waitFor(() => {
            expect(screen.queryByText('Transaction list refresh failed')).not.toBeInTheDocument()
        })
        expect(screen.getByText('Cached transaction')).toBeInTheDocument()
    })

    it('applies filters without changing month and resets pagination', async () => {
        const user = userEvent.setup()
        const requests: Array<{ page: string; type: string | null; month: string | null }> = []
        server.use(
            http.get('http://localhost:8787/transactions*', ({ request }) => {
                const url = new URL(request.url)
                const page = url.searchParams.get('page') ?? '1'
                const type = url.searchParams.get('type')
                requests.push({ page, type, month: url.searchParams.get('month') })

                return HttpResponse.json({
                    data: [
                        createTransaction({
                            id: `page-${page}-${type ?? 'all'}`,
                            merchant: `Page ${page}`,
                            type: type === 'INCOME' ? 'INCOME' : 'EXPENSE',
                        }),
                    ],
                    meta: { page: Number(page), total: 50, totalPages: 2 },
                })
            }),
        )

        renderTransactionsPage(null, '/transactions/list?month=2026-06&source=dashboard')

        expect(await screen.findByText('Page 1')).toBeInTheDocument()
        await user.click(screen.getByRole('button', { name: 'Next transaction page' }))
        expect(await screen.findByText('Page 2')).toBeInTheDocument()

        const monthTrigger = screen.getByRole('button', {
            name: 'Open transaction filters: June 2026',
        })
        await user.click(monthTrigger)
        expect(screen.getByRole('dialog', { name: 'Filters' })).toBeInTheDocument()
        expect(screen.queryByLabelText('Month')).not.toBeInTheDocument()
        expect(screen.queryByLabelText('Year')).not.toBeInTheDocument()
        await user.click(screen.getByRole('combobox', { name: 'Type' }))
        await user.click(await screen.findByRole('option', { name: 'Income' }))
        await user.type(screen.getByLabelText('Search'), 'market')

        expect(monthTrigger).toHaveAttribute('aria-label', 'Open transaction filters: June 2026')
        expect(requests).toHaveLength(2)
        expect(screen.getByTestId('location-probe')).toHaveTextContent(
            '/transactions/list?month=2026-06&source=dashboard',
        )

        await user.click(screen.getByRole('button', { name: 'Apply' }))

        expect(monthTrigger).toHaveAttribute(
            'aria-label',
            'Open transaction filters: June 2026, 2 active filters',
        )
        await waitFor(() => {
            expect(requests).toContainEqual({
                page: '1',
                type: 'INCOME',
                month: '2026-06',
            })
        })
        expect(screen.getByTestId('location-probe')).toHaveTextContent(
            '/transactions/list?source=dashboard&month=2026-06&search=market&type=INCOME',
        )
        expect(await screen.findByText('Page 1')).toBeInTheDocument()
        expect(
            screen.getByRole('navigation', { name: 'Transaction pagination' }),
        ).toHaveTextContent('Page 1 of 2')
    })

    it('normalizes a legacy period URL and requests its month with the total result count', async () => {
        const requests: URL[] = []
        server.use(
            http.get('http://localhost:8787/transactions*', ({ request }) => {
                requests.push(new URL(request.url))
                return HttpResponse.json({
                    data: [createTransaction({ id: 'one-result', merchant: 'One result' })],
                    meta: { page: 1, total: 9, totalPages: 1 },
                })
            }),
        )

        renderTransactionsPage(null, '/transactions/list?period=weekly&week=2026-11-23')

        expect(await screen.findByText('One result')).toBeInTheDocument()
        expect(screen.getByText('9 transactions')).toBeInTheDocument()
        expect(requests[0]?.searchParams.get('month')).toBe('2026-11')
        expect(requests[0]?.searchParams.has('startDate')).toBe(false)
        expect(requests[0]?.searchParams.has('endDate')).toBe(false)
        await waitFor(() => {
            expect(screen.getByTestId('location-probe')).toHaveTextContent(
                /^\/transactions\/list\?month=2026-11$/,
            )
        })
    })

    it('resets filters without changing month', async () => {
        const user = userEvent.setup()
        const requests: URL[] = []
        server.use(
            http.get('http://localhost:8787/transactions*', ({ request }) => {
                requests.push(new URL(request.url))
                return HttpResponse.json({ data: [], meta: { page: 1, total: 0, totalPages: 0 } })
            }),
        )
        renderTransactionsPage(null, '/transactions/list?month=2026-11&type=EXPENSE')

        const monthTrigger = screen.getByRole('button', {
            name: 'Open transaction filters: November 2026, 1 active filter',
        })
        await user.click(monthTrigger)
        await user.click(screen.getByRole('button', { name: 'Reset' }))
        expect(monthTrigger).toHaveAttribute(
            'aria-label',
            'Open transaction filters: November 2026, 1 active filter',
        )
        await user.click(screen.getByRole('button', { name: 'Apply' }))

        expect(monthTrigger).toHaveAttribute(
            'aria-label',
            'Open transaction filters: November 2026',
        )
        await waitFor(() => {
            expect(
                requests.some(
                    (request) =>
                        request.searchParams.get('month') === '2026-11' &&
                        !request.searchParams.has('type'),
                ),
            ).toBe(true)
        })
        expect(screen.getByTestId('location-probe')).toHaveTextContent(
            '/transactions/list?month=2026-11',
        )
    })

    it('preserves active filters when navigating between months', async () => {
        const user = userEvent.setup()
        renderTransactionsPage(null, '/transactions/list?month=2026-11&type=EXPENSE&search=market')

        expect(
            screen.getByRole('button', {
                name: 'Open transaction filters: November 2026, 2 active filters',
            }),
        ).toBeInTheDocument()
        await user.click(screen.getByRole('button', { name: 'Go to previous month' }))
        expect(
            screen.getByRole('button', {
                name: 'Open transaction filters: October 2026, 2 active filters',
            }),
        ).toBeInTheDocument()
        expect(screen.getByTestId('location-probe')).toHaveTextContent(
            '/transactions/list?month=2026-10&search=market&type=EXPENSE',
        )

        await user.click(screen.getByRole('button', { name: 'Go to next month' }))
        expect(screen.getByTestId('location-probe')).toHaveTextContent(
            '/transactions/list?month=2026-11&search=market&type=EXPENSE',
        )
    })

    it('discards cancelled filter drafts and restores applied values when reopened', async () => {
        const user = userEvent.setup()
        renderTransactionsPage(null, '/transactions/list?month=2026-11&type=EXPENSE&search=market')

        const monthTrigger = screen.getByRole('button', {
            name: 'Open transaction filters: November 2026, 2 active filters',
        })
        await user.click(monthTrigger)
        await user.clear(screen.getByLabelText('Search'))
        await user.type(screen.getByLabelText('Search'), 'draft')
        expect(monthTrigger).toHaveAttribute(
            'aria-label',
            'Open transaction filters: November 2026, 2 active filters',
        )
        await user.click(screen.getByRole('button', { name: 'Cancel' }))
        expect(monthTrigger).toHaveAttribute(
            'aria-label',
            'Open transaction filters: November 2026, 2 active filters',
        )
        await user.click(monthTrigger)

        expect(screen.getByRole('combobox', { name: 'Type' })).toHaveTextContent('Expense')
        expect(screen.getByLabelText('Search')).toHaveValue('market')
        expect(screen.getByTestId('location-probe')).toHaveTextContent('month=2026-11')
    })

    it('closes on Escape and restores focus to the month trigger', async () => {
        const user = userEvent.setup()
        renderTransactionsPage(null, '/transactions/list?month=2026-11&type=EXPENSE&search=market')

        const trigger = screen.getByRole('button', {
            name: 'Open transaction filters: November 2026, 2 active filters',
        })
        await user.click(trigger)
        expect(screen.getByRole('dialog', { name: 'Filters' })).toBeInTheDocument()

        await user.keyboard('{Escape}')

        expect(screen.queryByRole('dialog', { name: 'Filters' })).not.toBeInTheDocument()
        expect(trigger).toHaveAttribute(
            'aria-label',
            'Open transaction filters: November 2026, 2 active filters',
        )
        expect(trigger).toHaveFocus()
    })

    it('removes unavailable account and category filters from the indicator', async () => {
        renderTransactionsPage(
            null,
            '/transactions/list?month=2026-11&accountId=missing-account&categoryId=missing-category',
        )

        expect(await screen.findByText('No transactions found')).toBeInTheDocument()
        await waitFor(() => {
            expect(screen.getByTestId('location-probe')).toHaveTextContent(
                /^\/transactions\/list\?month=2026-11$/,
            )
        })
        expect(
            screen.getByRole('button', { name: 'Open transaction filters: November 2026' }),
        ).toBeInTheDocument()
    })

    it('defaults new transaction dates to the start of the selected month', async () => {
        const user = userEvent.setup()
        renderTransactionsPage(<PrimaryActionButton />, '/transactions/list?month=2026-05')

        await user.click(screen.getByTestId('primary-action-button'))

        expect(screen.getByLabelText(/Date/)).toHaveTextContent('May 1')
    })

    it('uses one overview request for page data and count, with only normalized supported filters', async () => {
        const overviewRequests: URL[] = []
        let historyRequestCount = 0
        server.use(
            http.get('http://localhost:8787/transactions/overview', ({ request }) => {
                const url = new URL(request.url)
                overviewRequests.push(url)
                return HttpResponse.json({
                    data: createTransactionOverview({ month: url.searchParams.get('month') ?? '' }),
                })
            }),
            http.get('http://localhost:8787/transactions', () => {
                historyRequestCount += 1
                return HttpResponse.json({
                    data: [],
                    meta: { page: 1, pageSize: 25, total: 0, totalPages: 0 },
                })
            }),
        )

        renderTransactionsPage(
            null,
            '/transactions?month=2026-11&type=EXPENSE&accountId=%20account-1%20&search=%20market%20',
        )

        expect(await screen.findByRole('heading', { name: 'Monthly totals' })).toBeInTheDocument()
        expect(screen.getByText('3 transactions')).toBeInTheDocument()
        expect(
            getOverviewTotals().getByText(normalizeCurrency(formatCurrency(100))),
        ).toBeInTheDocument()
        expect(overviewRequests).toHaveLength(1)
        expect(historyRequestCount).toBe(0)
        expect(overviewRequests[0]?.searchParams.get('month')).toBe('2026-11')
        expect(overviewRequests[0]?.searchParams.get('type')).toBe('EXPENSE')
        expect(overviewRequests[0]?.searchParams.get('accountId')).toBe('account-1')
        expect(overviewRequests[0]?.searchParams.get('search')).toBe('market')
        for (const unsupported of ['page', 'pageSize', 'startDate', 'endDate']) {
            expect(overviewRequests[0]?.searchParams.has(unsupported)).toBe(false)
        }

        const historyLink = screen.getByRole('link', { name: 'View transaction history' })
        const historyUrl = new URL(historyLink.getAttribute('href') ?? '', 'http://localhost')
        expect(historyUrl.pathname).toBe('/transactions/list')
        expect(historyUrl.searchParams.get('month')).toBe('2026-11')
        expect(historyUrl.searchParams.get('type')).toBe('EXPENSE')
        expect(historyUrl.searchParams.get('accountId')).toBe('account-1')
        expect(historyUrl.searchParams.get('search')).toBe('market')
    })

    it('does not show the old month data while a newly selected month is loading', async () => {
        const user = userEvent.setup()
        let enterNextMonth!: () => void
        let releaseNextMonth!: () => void
        const nextMonthEntered = new Promise<void>((resolve) => {
            enterNextMonth = resolve
        })
        const nextMonthPending = new Promise<void>((resolve) => {
            releaseNextMonth = resolve
        })
        server.use(
            http.get('http://localhost:8787/transactions/overview', async ({ request }) => {
                const month = new URL(request.url).searchParams.get('month') ?? '2026-11'
                if (month === '2026-12') {
                    enterNextMonth()
                    await nextMonthPending
                    return HttpResponse.json({ data: createEmptyOverview(month) })
                }
                return HttpResponse.json({ data: createTransactionOverview({ month }) })
            }),
        )

        renderTransactionsPage(null, '/transactions?month=2026-11')
        await screen.findByLabelText('Monthly financial totals')
        expect(
            getOverviewTotals().getByText(normalizeCurrency(formatCurrency(100))),
        ).toBeInTheDocument()

        try {
            await user.click(screen.getByRole('button', { name: 'Go to next month' }))
            await nextMonthEntered
            expect(screen.getByText('Loading monthly overview')).toBeInTheDocument()
            expect(screen.queryByLabelText('Monthly financial totals')).not.toBeInTheDocument()
            expect(screen.getByTestId('location-probe')).toHaveTextContent('month=2026-12')
        } finally {
            releaseNextMonth()
        }

        expect(await screen.findByText('No transactions this month')).toBeInTheDocument()
    })

    it('retries an initial overview error and shows valid empty results', async () => {
        const user = userEvent.setup()
        let requestCount = 0
        server.use(
            http.get('http://localhost:8787/transactions/overview', () => {
                requestCount += 1
                if (requestCount === 1) {
                    return HttpResponse.json(
                        { error: { code: 'INTERNAL_ERROR', message: 'Overview unavailable' } },
                        { status: 500 },
                    )
                }
                return HttpResponse.json({ data: createEmptyOverview('2026-11') })
            }),
        )

        renderTransactionsPage(null, '/transactions?month=2026-11&type=EXPENSE')
        expect(await screen.findByText('Overview unavailable')).toBeInTheDocument()
        expect(screen.getByRole('alert')).toHaveTextContent('Could not load transaction overview')
        expect(screen.getByText('Transaction count unavailable')).toBeInTheDocument()
        expect(screen.queryByText('Retry transaction count')).not.toBeInTheDocument()
        await user.click(screen.getByRole('button', { name: 'Retry' }))

        expect(await screen.findByText('No matching transactions')).toBeInTheDocument()
        expect(screen.getByText('0 transactions')).toBeInTheDocument()
        expect(screen.getByRole('heading', { name: 'Monthly totals' })).toBeInTheDocument()
        expect(
            getOverviewTotals()
                .getByText('Income')
                .parentElement?.textContent?.replace(/\u00a0/g, ' '),
        ).toContain(normalizeCurrency(formatCurrency(0)))
        expect(requestCount).toBe(2)
    })

    it('preserves same-selection overview data and offers a retry after background failure', async () => {
        const user = userEvent.setup()
        let requestCount = 0
        server.use(
            http.get('http://localhost:8787/transactions/overview', ({ request }) => {
                requestCount += 1
                if (requestCount === 2) {
                    return HttpResponse.json(
                        { error: { code: 'INTERNAL_ERROR', message: 'Overview refresh failed' } },
                        { status: 500 },
                    )
                }
                return HttpResponse.json({
                    data: createTransactionOverview({
                        month: new URL(request.url).searchParams.get('month') ?? '2026-11',
                    }),
                })
            }),
        )

        renderTransactionsPage(<RefreshOverview />, '/transactions?month=2026-11')
        await screen.findByLabelText('Monthly financial totals')
        expect(
            getOverviewTotals().getByText(normalizeCurrency(formatCurrency(100))),
        ).toBeInTheDocument()
        await user.click(screen.getByRole('button', { name: 'Refresh overview' }))

        expect(await screen.findAllByText('Overview refresh failed')).toHaveLength(2)
        expect(screen.queryByText('Retry transaction count')).not.toBeInTheDocument()
        expect(
            getOverviewTotals().getByText(normalizeCurrency(formatCurrency(100))),
        ).toBeInTheDocument()
        await user.click(screen.getByRole('button', { name: /^Retry$/ }))

        await waitFor(() => {
            expect(requestCount).toBe(3)
            expect(screen.queryByText('Overview refresh failed')).not.toBeInTheDocument()
        })
        expect(
            getOverviewTotals().getByText(normalizeCurrency(formatCurrency(100))),
        ).toBeInTheDocument()
    })

    it('retries overview data when transaction count metadata is missing', async () => {
        const user = userEvent.setup()
        let requestCount = 0
        server.use(
            http.get('http://localhost:8787/transactions/overview', ({ request }) => {
                requestCount += 1
                const month = new URL(request.url).searchParams.get('month') ?? '2026-11'
                if (requestCount === 1) {
                    const overview = createTransactionOverview({ month })
                    const {
                        totals: { incomeTotal, expenseTotal, transferTotal, netTotal },
                    } = overview
                    return HttpResponse.json({
                        data: {
                            ...overview,
                            totals: { incomeTotal, expenseTotal, transferTotal, netTotal },
                        },
                    })
                }
                return HttpResponse.json({ data: createEmptyOverview(month) })
            }),
        )

        renderTransactionsPage(null, '/transactions?month=2026-11')

        expect(await screen.findByText('Transaction count unavailable')).toBeInTheDocument()
        expect(
            screen.getByText('Transaction count metadata is unavailable. Please try again.'),
        ).toBeInTheDocument()
        expect(screen.queryByText('Retry transaction count')).not.toBeInTheDocument()
        await user.click(screen.getByRole('button', { name: 'Retry' }))

        expect(await screen.findByText('0 transactions')).toBeInTheDocument()
        expect(requestCount).toBe(2)
    })

    it('retries history data when pagination count metadata is missing', async () => {
        const user = userEvent.setup()
        let requestCount = 0
        server.use(
            http.get('http://localhost:8787/transactions', () => {
                requestCount += 1
                return requestCount === 1
                    ? HttpResponse.json({ data: [] })
                    : HttpResponse.json({
                          data: [],
                          meta: { page: 1, pageSize: 25, total: 4, totalPages: 1 },
                      })
            }),
        )

        renderTransactionsPage(null, '/transactions/list?month=2026-11')

        expect(await screen.findByText('Transaction count unavailable')).toBeInTheDocument()
        expect(
            screen.getByText('Transaction count metadata is unavailable. Please try again.'),
        ).toBeInTheDocument()
        expect(screen.queryByText('Retry transaction count')).not.toBeInTheDocument()
        await user.click(screen.getByRole('button', { name: 'Retry' }))

        expect(await screen.findByText('4 transactions')).toBeInTheDocument()
        expect(requestCount).toBe(2)
    })

    it('shows independent transaction option and overview retry alerts on an initial failure', async () => {
        server.use(
            http.get('http://localhost:8787/accounts*', () =>
                HttpResponse.json({ error: { message: 'Accounts unavailable' } }, { status: 500 }),
            ),
            http.get('http://localhost:8787/sections*', () =>
                HttpResponse.json(
                    { error: { message: 'Categories unavailable' } },
                    { status: 500 },
                ),
            ),
            http.get('http://localhost:8787/transactions/overview', () =>
                HttpResponse.json({ error: { message: 'Overview unavailable' } }, { status: 500 }),
            ),
        )

        renderTransactionsPage(null, '/transactions?month=2026-11')

        expect(await screen.findByText('Accounts unavailable')).toBeInTheDocument()
        expect(screen.getByText('Categories unavailable')).toBeInTheDocument()
        expect(screen.getByText('Overview unavailable')).toBeInTheDocument()
        expect(screen.getByText('Transaction count unavailable')).toBeInTheDocument()
        expect(screen.queryByText('Retry transaction count')).not.toBeInTheDocument()
        expect(screen.getByRole('button', { name: 'Retry accounts' })).toBeInTheDocument()
        expect(screen.getByRole('button', { name: 'Retry categories' })).toBeInTheDocument()
        expect(screen.getByRole('button', { name: 'Retry' })).toBeInTheDocument()
    })
})
