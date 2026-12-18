import type { Meta, StoryObj } from '@storybook/react-vite'

import { createTransactionOverview } from '@/test/fixtures/domain'

import { TransactionCashFlowChart } from './TransactionCashFlowChart'

const mixedSeries = createTransactionOverview().dailyCashFlow
const zeroSeries = mixedSeries.map((day) => ({
    ...day,
    incomeTotal: 0,
    expenseTotal: 0,
    transferTotal: 0,
    netTotal: 0,
}))

const meta = {
    title: 'Design System/Product/Transactions/Overview/Daily Cash Flow',
    component: TransactionCashFlowChart,
    tags: ['autodocs'],
    parameters: {
        docs: {
            description: {
                component:
                    'Accessible daily income and expense chart for the selected month. Transfers are excluded, and a data table provides exact daily values.',
            },
        },
    },
} satisfies Meta<typeof TransactionCashFlowChart>

export default meta
type Story = StoryObj<typeof meta>

export const MixedActivity: Story = {
    args: { dailyCashFlow: mixedSeries },
}

export const NoCashFlowActivity: Story = {
    args: { dailyCashFlow: zeroSeries },
}
