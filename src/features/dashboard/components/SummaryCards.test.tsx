import { fireEvent, screen, within } from '@testing-library/react'
import type { ComponentProps } from 'react'
import { describe, expect, it, vi } from 'vitest'

import { render } from '@/test/utils/render'

import { SummaryCards } from './SummaryCards'

describe('SummaryCards', () => {
    const summary = {
        month: '2026-06',
        period: { startDate: '2026-06-01', endDate: '2026-07-01' },
        totals: {
            incomeTotal: 0,
            expenseTotal: 0,
            transferTotal: 900,
            netTotal: 0,
            transactionCount: 0,
        },
        topExpenseCategories: [],
        topIncomeCategories: [],
        accountBreakdown: [],
        recentTransactions: [],
    }

    const renderSummary = (overrides: Partial<ComponentProps<typeof SummaryCards>> = {}) =>
        render(
            <SummaryCards
                month="2026-06"
                currentBalance={0}
                isBalanceLoading={false}
                summary={summary}
                isSummaryLoading={false}
                isSummaryError={false}
                isSummaryFetching={false}
                onRetrySummary={() => {}}
                {...overrides}
            />,
            { initialEntries: ['/dashboard'] },
        )

    it('prioritizes current balance and keeps zero monthly totals distinct from transfers', () => {
        const { container } = render(
            <SummaryCards
                month="2026-06"
                currentBalance={0}
                isBalanceLoading={false}
                summary={summary}
                isSummaryLoading={false}
                isSummaryError={false}
                isSummaryFetching={false}
                onRetrySummary={() => {}}
            />,
            { initialEntries: ['/dashboard'] },
        )

        expect(screen.getByRole('region', { name: 'Current account balance' })).toBeInTheDocument()
        expect(screen.getByText('Total current balance')).toBeInTheDocument()
        expect(screen.getByText('Income this month')).toBeInTheDocument()
        expect(screen.getByText('Expenses this month')).toBeInTheDocument()
        expect(screen.getByText('Net cash flow this month')).toBeInTheDocument()
        expect(screen.getAllByText(/0,00\s*\$/)).toHaveLength(4)
        expect(screen.queryByText(/900,00/)).not.toBeInTheDocument()
        expect(screen.getByRole('link', { name: 'View transaction overview' })).toHaveAttribute(
            'href',
            '/transactions?month=2026-06',
        )

        const monthlyMetrics = container.querySelector('[aria-label="Monthly financial activity"]')
        expect(monthlyMetrics?.querySelectorAll('dt')).toHaveLength(3)
        expect(monthlyMetrics?.querySelectorAll('dd')).toHaveLength(3)
    })

    it('formats large values without collapsing the columns and preserves a negative net', () => {
        const { container } = render(
            <SummaryCards
                month="2026-06"
                currentBalance={123456789.99}
                isBalanceLoading={false}
                summary={{
                    ...summary,
                    totals: {
                        ...summary.totals,
                        incomeTotal: 123456789.99,
                        expenseTotal: 98765432.1,
                        netTotal: -1234567.89,
                    },
                }}
                isSummaryLoading={false}
                isSummaryError={false}
                isSummaryFetching={false}
                onRetrySummary={() => {}}
            />,
            { initialEntries: ['/dashboard'] },
        )

        const monthly = container.querySelector(
            '[aria-label="Monthly financial activity"]',
        ) as HTMLElement
        expect(within(monthly).getByText(/123\s*456\s*789,99\s*\$/)).toBeInTheDocument()
        expect(within(monthly).getByText(/98\s*765\s*432,10\s*\$/)).toBeInTheDocument()
        expect(within(monthly).getByText(/-1\s*234\s*567,89\s*\$/)).toBeInTheDocument()
        expect(screen.getByText('Net cash flow this month')).toBeInTheDocument()

        expect(monthly).toHaveClass('sm:grid-cols-3')
        expect(monthly.querySelectorAll(':scope > div')).toHaveLength(3)
        monthly.querySelectorAll('dd').forEach((value) => {
            expect(value).toHaveClass('min-w-0', 'break-words')
        })
    })

    it('does not fabricate monthly amounts while the summary is loading', () => {
        renderSummary({
            currentBalance: null,
            isBalanceLoading: true,
            summary: undefined,
            isSummaryLoading: true,
        })

        expect(screen.getByText('Loading…')).toBeInTheDocument()
        expect(screen.getByText('Loading monthly activity')).toBeInTheDocument()
        expect(screen.queryByText(/0,00\s*\$/)).not.toBeInTheDocument()
    })

    it('retains cached monthly amounts when a background refresh fails', () => {
        const onRetrySummary = vi.fn()
        renderSummary({
            summary: {
                ...summary,
                totals: { ...summary.totals, incomeTotal: 125, netTotal: 25 },
            },
            isSummaryError: true,
            summaryErrorMessage: 'Summary refresh failed',
            onRetrySummary,
        })

        expect(screen.getByText('Summary refresh failed')).toBeInTheDocument()
        expect(screen.getByText(/125,00\s*\$/)).toBeInTheDocument()
        expect(screen.getByText('Net cash flow this month').parentElement).toHaveTextContent(
            /25,00\s*\$/,
        )
        fireEvent.click(screen.getByRole('button', { name: 'Retry' }))
        expect(onRetrySummary).toHaveBeenCalledOnce()
    })
})
