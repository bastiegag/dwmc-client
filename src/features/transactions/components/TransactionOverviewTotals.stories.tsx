import type { Meta, StoryObj } from '@storybook/react-vite'

import { TransactionOverviewTotals } from './TransactionOverviewTotals'

const meta = {
    title: 'Design System/Product/Transactions/Overview/Monthly Totals',
    component: TransactionOverviewTotals,
    tags: ['autodocs'],
    parameters: {
        docs: {
            description: {
                component:
                    'Summarizes monthly income, expenses, transfers, and net cash flow. Net cash flow excludes transfers, with sign-based emphasis.',
            },
        },
    },
} satisfies Meta<typeof TransactionOverviewTotals>

export default meta
type Story = StoryObj<typeof meta>

export const PositiveNet: Story = {
    args: {
        totals: {
            incomeTotal: 4250,
            expenseTotal: 3180,
            transferTotal: 500,
            netTotal: 1070,
            transactionCount: 42,
        },
    },
}

export const NegativeNetAndLargeAmounts: Story = {
    args: {
        totals: {
            incomeTotal: 1_000,
            expenseTotal: 9_999_999_999.99,
            transferTotal: 25_000,
            netTotal: -9_999_998_999.99,
            transactionCount: 104,
        },
    },
}

export const ZeroActivity: Story = {
    args: {
        totals: {
            incomeTotal: 0,
            expenseTotal: 0,
            transferTotal: 0,
            netTotal: 0,
            transactionCount: 0,
        },
    },
}
