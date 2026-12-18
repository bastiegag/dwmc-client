import { MemoryRouter } from 'react-router-dom'

import type { Meta, StoryObj } from '@storybook/react-vite'

import type { MonthlySummary } from '@/features/dashboard/types/summary.types'

import { SummaryCards } from './SummaryCards'

const summary = (overrides: Partial<MonthlySummary['totals']> = {}): MonthlySummary => ({
    month: '2026-06',
    period: { startDate: '2026-06-01', endDate: '2026-07-01' },
    totals: {
        incomeTotal: 3200,
        expenseTotal: 1280,
        transferTotal: 0,
        netTotal: 1920,
        transactionCount: 18,
        ...overrides,
    },
    topExpenseCategories: [],
    topIncomeCategories: [],
    accountBreakdown: [],
    recentTransactions: [],
})

const meta = {
    title: 'Design System/Product/Dashboard/Financial Summary',
    component: SummaryCards,
    tags: ['autodocs'],
    decorators: [
        (Story) => (
            <MemoryRouter initialEntries={['/dashboard']}>
                <Story />
            </MemoryRouter>
        ),
    ],
    parameters: {
        docs: {
            description: {
                component:
                    'Prioritizes current account balance, then presents income, expenses, and net cash flow for the current month.',
            },
        },
    },
    args: {
        month: '2026-06',
        currentBalance: 4850.5,
        isBalanceLoading: false,
        summary: summary(),
        isSummaryLoading: false,
        isSummaryError: false,
        isSummaryFetching: false,
        onRetrySummary: () => {},
    },
} satisfies Meta<typeof SummaryCards>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}

export const NegativeTotalBalance: Story = {
    args: {
        currentBalance: -125.5,
    },
}

export const NegativeNetCashFlow: Story = {
    args: {
        summary: summary({ incomeTotal: 800, expenseTotal: 1250, netTotal: -450 }),
    },
}

export const LargeAmounts: Story = {
    args: {
        currentBalance: 123456789.99,
        summary: summary({
            incomeTotal: 123456789.99,
            expenseTotal: 98765432.1,
            netTotal: 24691357.89,
        }),
    },
}

export const NoMonthlyActivity: Story = {
    args: {
        currentBalance: 1250,
        summary: summary({
            incomeTotal: 0,
            expenseTotal: 0,
            transferTotal: 0,
            netTotal: 0,
            transactionCount: 0,
        }),
    },
}

export const LoadingMonthlyActivity: Story = {
    args: {
        summary: undefined,
        isSummaryLoading: true,
    },
}

export const SummaryRefreshError: Story = {
    args: {
        isSummaryError: true,
        summaryErrorMessage: 'The latest monthly activity could not be loaded.',
    },
}
