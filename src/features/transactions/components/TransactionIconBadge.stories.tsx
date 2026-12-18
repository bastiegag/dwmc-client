import type { Meta, StoryObj } from '@storybook/react-vite'

import { SEMANTIC_COLOR_OPTIONS } from '@/shared/semantic-colors'

import { TransactionIconBadge } from './TransactionIconBadge'

const meta = {
    title: 'Design System/Product/Transactions/Transaction Icon Badge',
    component: TransactionIconBadge,
    tags: ['autodocs'],
    argTypes: {
        sectionColor: {
            control: { type: 'select' },
            options: SEMANTIC_COLOR_OPTIONS.map(({ value }) => value),
        },
    },
    parameters: { layout: 'centered' },
} satisfies Meta<typeof TransactionIconBadge>

export default meta
type Story = StoryObj<typeof meta>

export const Expense: Story = {
    args: {
        type: 'EXPENSE',
        categoryIcon: 'shopping-bag',
        sectionColor: 'secondary',
    },
}

export const MissingCategory: Story = {
    args: { type: 'EXPENSE', categoryIcon: 'not-a-finance-icon', sectionColor: null },
}

export const Transfer: Story = { args: { type: 'TRANSFER' } }
export const DarkTransfer: Story = {
    args: { type: 'TRANSFER' },
    render: (args) => (
        <div className="dark rounded-xl bg-background p-4">
            <TransactionIconBadge {...args} />
        </div>
    ),
}
export const DarkTheme: Story = {
    args: Expense.args,
    render: (args) => (
        <div className="dark rounded-xl bg-background p-4">
            <TransactionIconBadge {...args} />
        </div>
    ),
}
