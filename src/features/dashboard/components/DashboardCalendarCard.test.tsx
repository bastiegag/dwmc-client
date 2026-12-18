import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'

import type { TransactionOverview } from '@/features/transactions'

import { render, screen } from '@/test/utils/render'

import { DashboardCalendarCard } from './DashboardCalendarCard'

const overview: TransactionOverview = {
    month: '2026-06',
    totals: {
        incomeTotal: 650,
        expenseTotal: 300,
        transferTotal: 400,
        netTotal: 350,
        transactionCount: 5,
    },
    counts: { income: 2, expense: 2, transfer: 1 },
    dailyCashFlow: [
        {
            date: '2026-06-05',
            incomeTotal: 500,
            expenseTotal: 150,
            transferTotal: 0,
            netTotal: 350,
        },
        {
            date: '2026-06-06',
            incomeTotal: 150,
            expenseTotal: 150,
            transferTotal: 0,
            netTotal: 0,
        },
        {
            date: '2026-06-07',
            incomeTotal: 0,
            expenseTotal: 0,
            transferTotal: 400,
            netTotal: 0,
        },
    ],
    expenseBreakdown: [],
}

describe('DashboardCalendarCard', () => {
    const getDay = (date: string) =>
        screen
            .getAllByTestId('dashboard-calendar-day')
            .find((day) => day.getAttribute('data-date') === date) as HTMLElement

    afterEach(() => {
        vi.useRealTimers()
    })

    it('renders daily net cash flow with complete accessible activity descriptions', () => {
        vi.useFakeTimers()
        vi.setSystemTime(new Date(2026, 5, 15, 12))

        render(
            <DashboardCalendarCard month="2026-06" overview={overview} onMonthChange={() => {}} />,
        )

        expect(screen.getByRole('region', { name: /calendar for juin 2026/i })).toBeInTheDocument()
        expect(screen.getAllByText('June 2026')).toHaveLength(1)
        expect(screen.getAllByTestId('dashboard-calendar-day')).not.toHaveLength(0)
        expect(getDay('2026-06-05')).toHaveTextContent('+350,00')
        expect(getDay('2026-06-05')).toHaveAccessibleDescription(
            expect.stringContaining('net cash flow +350,00'),
        )
        expect(getDay('2026-06-06')).toHaveAccessibleDescription(
            expect.stringContaining('Income 150,00'),
        )
        expect(getDay('2026-06-07')).toHaveAccessibleDescription(
            expect.stringContaining('transfers 400,00'),
        )
        expect(getDay('2026-06-15')).toHaveAccessibleDescription(
            expect.stringContaining('Current day'),
        )
    })

    it('navigates months independently through the existing calendar controls', async () => {
        const user = userEvent.setup()
        const onMonthChange = vi.fn()

        render(
            <DashboardCalendarCard
                month="2026-12"
                overview={{ ...overview, month: '2026-12', dailyCashFlow: [] }}
                onMonthChange={onMonthChange}
            />,
        )

        await user.click(screen.getByRole('button', { name: /next month/i }))

        expect(onMonthChange).toHaveBeenCalledWith('2027-01')
    })

    it('does not fabricate amounts while loading or after an initial error', () => {
        const { rerender } = render(
            <DashboardCalendarCard month="2026-06" isLoading onRetry={() => {}} />,
        )

        expect(screen.getByText('Loading calendar activity')).toBeInTheDocument()
        expect(screen.getAllByText('…').length).toBeGreaterThan(0)
        expect(screen.queryByText(/0,00/)).not.toBeInTheDocument()

        rerender(
            <DashboardCalendarCard
                month="2026-06"
                isError
                errorMessage="Calendar unavailable"
                onRetry={() => {}}
            />,
        )

        expect(screen.getByText('Calendar unavailable')).toBeInTheDocument()
        expect(screen.getByRole('region', { name: /calendar for juin 2026/i })).toBeInTheDocument()
        expect(screen.getByRole('button', { name: /previous month/i })).toBeInTheDocument()
        expect(screen.getByRole('button', { name: /next month/i })).toBeInTheDocument()
        expect(getDay('2026-06-05')).toHaveTextContent('—')
        expect(getDay('2026-06-05')).toHaveAccessibleDescription(
            expect.stringContaining('Financial activity is unavailable'),
        )
    })

    it('keeps cached data visible with a stale warning', () => {
        render(
            <DashboardCalendarCard
                month="2026-06"
                overview={overview}
                isError
                errorMessage="Calendar refresh failed"
                onRetry={() => {}}
            />,
        )

        expect(screen.getByText('Calendar refresh failed')).toBeInTheDocument()
        expect(getDay('2026-06-05')).toHaveAccessibleDescription(expect.stringContaining('350'))
    })
})
