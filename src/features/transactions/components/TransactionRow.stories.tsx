import type { Meta, StoryObj } from '@storybook/react-vite'
import { fn } from 'storybook/test'

import { SEMANTIC_COLOR_OPTIONS } from '@/shared/semantic-colors'

import { TransactionRow } from './TransactionRow'

const meta = {
    title: 'Design System/Product/Transactions/Transaction Row',
    component: TransactionRow,
    tags: ['autodocs'],
    argTypes: {
        sectionColor: {
            control: { type: 'select' },
            options: SEMANTIC_COLOR_OPTIONS.map(({ value }) => value),
        },
    },
    parameters: {
        docs: {
            description: {
                component:
                    'Presentational transaction row shared by the dashboard and full transaction list.',
            },
        },
    },
} satisfies Meta<typeof TransactionRow>

export default meta
type Story = StoryObj<typeof meta>

export const Expense: Story = {
    args: {
        type: 'EXPENSE',
        amount: 84.32,
        date: '2026-11-06',
        description: 'Neighbourhood Market',
        secondaryText: 'Groceries · Chequing',
        categoryIcon: 'shopping-cart',
        sectionColor: 'secondary',
    },
}

export const Interactive: Story = {
    args: {
        ...Expense.args,
        onSelect: fn(),
    },
}

export const Income: Story = {
    args: {
        type: 'INCOME',
        amount: 3250,
        date: '2026-11-06',
        description: 'Payroll',
        secondaryText: 'Salary · Chequing',
        categoryIcon: 'briefcase-business',
        sectionColor: 'success',
    },
}

export const Transfer: Story = {
    args: {
        type: 'TRANSFER',
        amount: 500,
        date: '2026-11-06',
        secondaryText: 'Chequing → Savings',
    },
}

export const NoDescription: Story = {
    args: {
        type: 'EXPENSE',
        amount: 84.32,
        date: '2026-11-06',
        secondaryText: 'Groceries · Chequing',
        categoryIcon: 'shopping-cart',
        sectionColor: 'secondary',
    },
}

export const LongDescriptionAndLargeAmount: Story = {
    args: {
        ...Expense.args,
        amount: 1234567890.12,
        description:
            'An exceptionally long merchant name that wraps within the available transaction row width',
    },
    render: (args) => (
        <div className="max-w-[320px]">
            <TransactionRow {...args} />
        </div>
    ),
}

export const DarkTheme: Story = {
    args: Expense.args,
    render: (args) => (
        <div className="dark rounded-xl bg-background p-4">
            <TransactionRow {...args} />
        </div>
    ),
}
