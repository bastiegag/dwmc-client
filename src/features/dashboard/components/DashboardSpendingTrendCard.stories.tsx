import type { Meta, StoryObj } from '@storybook/react-vite'

import type { TransactionOverview } from '@/features/transactions'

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

const currentOverview = createOverview('2026-06', { 2: 25, 4: 75, 12: 50 })
const historicalOverviews = [
    createOverview('2026-05', { 2: 40, 4: 60, 12: 80 }),
    createOverview('2026-04', { 2: 30, 4: 70, 12: 90 }),
    createOverview('2026-03', { 2: 20, 4: 80, 12: 70 }),
]

const meta = {
    title: 'Design System/Product/Dashboard/Spending Trend',
    component: DashboardSpendingTrendCard,
    tags: ['autodocs'],
    args: {
        month: '2026-06',
        today: '2026-06-15',
        currentOverview,
        historicalOverviews,
        onRetryCurrent: () => {},
        onRetryHistorical: () => {},
    },
} satisfies Meta<typeof DashboardSpendingTrendCard>

export default meta
type Story = StoryObj<typeof meta>

export const TypicalSpending: Story = {}

export const NoSpending: Story = {
    args: {
        currentOverview: createOverview('2026-06', {}),
        historicalOverviews: [
            createOverview('2026-05', {}),
            createOverview('2026-04', {}),
            createOverview('2026-03', {}),
        ],
    },
}

export const NoHistoricalComparison: Story = {
    args: { historicalOverviews: [undefined, undefined, undefined] },
}

export const HistoricalLoading: Story = {
    args: {
        historicalOverviews: [undefined, undefined, undefined],
        isHistoricalLoading: true,
    },
}

export const HistoricalError: Story = {
    args: {
        historicalOverviews: [undefined, undefined, undefined],
        isHistoricalError: true,
        historicalErrorMessage: 'Historical spending is temporarily unavailable.',
    },
}

export const CurrentMonthError: Story = {
    args: {
        currentOverview: undefined,
        isCurrentError: true,
        currentErrorMessage: 'Current spending is temporarily unavailable.',
    },
}

export const FutureDatedExpenses: Story = {
    args: {
        today: '2026-06-05',
        currentOverview: createOverview('2026-06', { 2: 25, 20: 200 }),
    },
}

export const LargeAmounts: Story = {
    args: {
        currentOverview: createOverview('2026-06', { 2: 123456789.99 }),
        historicalOverviews: [
            createOverview('2026-05', { 2: 123456789.99 }),
            createOverview('2026-04', { 2: 123456789.99 }),
            createOverview('2026-03', { 2: 123456789.99 }),
        ],
    },
}

export const February: Story = {
    args: {
        month: '2028-02',
        today: '2028-02-20',
        currentOverview: createOverview('2028-02', { 2: 25, 20: 75 }),
        historicalOverviews: [
            createOverview('2028-01', { 2: 30 }),
            createOverview('2027-12', { 2: 40 }),
            createOverview('2027-11', { 2: 50 }),
        ],
    },
}

export const DarkTheme: Story = {
    ...TypicalSpending,
    render: (args) => (
        <div className="dark max-w-xl rounded-xl bg-background p-4">
            <DashboardSpendingTrendCard {...args} />
        </div>
    ),
}
