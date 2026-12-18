import { describe, expect, it, vi } from 'vitest'

import type { TransactionOverview } from '@/features/transactions'

import { render, screen } from '@/test/utils/render'

import { DashboardSpendingTrendCard } from './DashboardSpendingTrendCard'

const createOverview = (month: string, expenses: Record<number, number>): TransactionOverview => ({
    month,
    totals: {
        incomeTotal: 0,
        expenseTotal: Object.values(expenses).reduce((sum, value) => sum + value, 0),
        transferTotal: 0,
        netTotal: 0,
        transactionCount: Object.keys(expenses).length,
    },
    counts: { income: 0, expense: Object.keys(expenses).length, transfer: 0 },
    dailyCashFlow: Object.entries(expenses).map(([day, expenseTotal]) => ({
        date: `${month}-${day.padStart(2, '0')}`,
        incomeTotal: 0,
        expenseTotal,
        transferTotal: 0,
        netTotal: -expenseTotal,
    })),
    expenseBreakdown: [],
})

const currentOverview = createOverview('2026-06', { 2: 25, 4: 75 })
const historicalOverviews = [
    createOverview('2026-05', { 2: 20, 4: 80 }),
    createOverview('2026-04', { 2: 30, 4: 70 }),
    createOverview('2026-03', { 2: 40, 4: 60 }),
]

describe('DashboardSpendingTrendCard', () => {
    it('renders through-today spending, historical legend, and exact accessible values', () => {
        render(
            <DashboardSpendingTrendCard
                month="2026-06"
                today="2026-06-15"
                currentOverview={currentOverview}
                historicalOverviews={historicalOverviews}
            />,
        )

        expect(screen.getByRole('heading', { name: 'Spending trend' })).toBeInTheDocument()
        expect(screen.getByText('Spent this month')).toBeInTheDocument()
        expect(screen.getByText('Through today').previousElementSibling).toHaveTextContent(
            /100,00\s*\$/,
        )
        expect(screen.getByText('Through today')).toBeInTheDocument()
        expect(screen.getByRole('group', { name: 'Chart legend' })).toHaveTextContent(
            'This month3-month average',
        )
        expect(screen.getByRole('table', { name: 'Cumulative spending by day' })).toHaveTextContent(
            '100,00',
        )
    })

    it('does not include future expenses in the displayed amount or current series', () => {
        render(
            <DashboardSpendingTrendCard
                month="2026-06"
                today="2026-06-05"
                currentOverview={createOverview('2026-06', { 2: 25, 20: 200 })}
                historicalOverviews={[undefined, undefined, undefined]}
            />,
        )

        expect(screen.getByText('Through today').previousElementSibling).toHaveTextContent(
            /25,00\s*\$/,
        )
        expect(screen.getByRole('table', { name: 'Cumulative spending by day' })).toHaveTextContent(
            'Unavailable',
        )
    })

    it('keeps current spending visible when historical data is unavailable', () => {
        render(
            <DashboardSpendingTrendCard
                month="2026-06"
                currentOverview={currentOverview}
                historicalOverviews={[undefined, undefined, undefined]}
                isHistoricalError
                historicalErrorMessage="Historical data unavailable."
                onRetryHistorical={vi.fn()}
            />,
        )

        expect(screen.getByText('Through today').previousElementSibling).toHaveTextContent(
            /100,00\s*\$/,
        )
        expect(screen.getByText('3-month average unavailable')).toBeInTheDocument()
        expect(screen.getByRole('button', { name: 'Retry comparison' })).toBeInTheDocument()
        expect(screen.getByRole('group', { name: 'Chart legend' })).toHaveTextContent('This month')
        expect(screen.getByRole('group', { name: 'Chart legend' })).not.toHaveTextContent(
            '3-month average',
        )
    })

    it('shows loading and current error states without fabricating a spending amount', () => {
        const { rerender } = render(
            <DashboardSpendingTrendCard
                month="2026-06"
                historicalOverviews={[]}
                isCurrentLoading
            />,
        )
        expect(screen.getByText('Loading spending trend')).toBeInTheDocument()
        expect(screen.getByText('—')).toBeInTheDocument()

        rerender(
            <DashboardSpendingTrendCard
                month="2026-06"
                historicalOverviews={[]}
                isCurrentError
                currentErrorMessage="Current data unavailable."
                onRetryCurrent={vi.fn()}
            />,
        )
        expect(screen.getByText('Could not load spending trend')).toBeInTheDocument()
        expect(screen.getByRole('button', { name: 'Retry spending' })).toBeInTheDocument()
    })
})
