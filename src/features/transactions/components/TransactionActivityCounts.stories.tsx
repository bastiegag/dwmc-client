import type { Meta, StoryObj } from '@storybook/react-vite'

import { TransactionActivityCounts } from './TransactionActivityCounts'

const meta = {
    title: 'Design System/Product/Transactions/Overview/Activity Counts',
    component: TransactionActivityCounts,
    tags: ['autodocs'],
    parameters: {
        docs: {
            description: {
                component:
                    'Displays the income, expense, and transfer counts for the selected Transactions Overview result.',
            },
        },
    },
} satisfies Meta<typeof TransactionActivityCounts>

export default meta
type Story = StoryObj<typeof meta>

export const MixedActivity: Story = {
    args: { counts: { income: 2, expense: 36, transfer: 4 } },
}

export const TransferOnly: Story = {
    args: { counts: { income: 0, expense: 0, transfer: 2 } },
}

export const SingularActivity: Story = {
    args: { counts: { income: 1, expense: 1, transfer: 1 } },
}

export const LargeCounts: Story = {
    args: { counts: { income: 1250, expense: 9876, transfer: 321 } },
}
