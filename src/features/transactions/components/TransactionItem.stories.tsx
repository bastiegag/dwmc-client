import type { Meta, StoryObj } from '@storybook/react-vite'
import { fn } from 'storybook/test'

import type { Transaction } from '@/features/transactions/types/transaction.types'

import { SEMANTIC_COLOR_OPTIONS } from '@/shared/semantic-colors'

import { TransactionItem } from './TransactionItem'

const transaction: Transaction = {
    id: 'transaction-groceries',
    type: 'EXPENSE',
    amount: 84.32,
    date: '2026-10-02',
    merchant: 'Neighbourhood Market',
    note: null,
    accountId: 'account-chequing',
    fromAccountId: null,
    toAccountId: null,
    categoryId: 'category-groceries',
    createdAt: '2026-10-02T12:00:00.000Z',
    updatedAt: '2026-10-02T12:00:00.000Z',
    account: {
        id: 'account-chequing',
        name: 'Household account',
        isSystem: true,
        color: 'destructive',
        icon: 'wallet',
    },
    category: {
        id: 'category-groceries',
        name: 'Groceries',
        icon: 'shopping-cart',
        sectionId: 'needs',
    },
}

const withTransaction = (overrides: Partial<Transaction>): Transaction => ({
    ...transaction,
    ...overrides,
})

const transferTransaction = withTransaction({
    id: 'transaction-transfer',
    type: 'TRANSFER',
    amount: 500,
    merchant: null,
    note: null,
    categoryId: null,
    category: null,
    accountId: null,
    account: null,
    fromAccountId: 'account-chequing',
    toAccountId: 'account-savings',
    fromAccount: {
        id: 'account-chequing',
        name: 'Household account',
        isSystem: true,
        color: 'destructive',
        icon: 'wallet',
    },
    toAccount: {
        id: 'account-savings',
        name: 'Long-term savings',
        isSystem: false,
        color: 'success',
        icon: 'piggy-bank',
    },
})

const meta = {
    title: 'Design System/Product/Transactions/Transaction Item',
    component: TransactionItem,
    tags: ['autodocs'],
    argTypes: {
        sectionColor: {
            control: { type: 'select' },
            options: SEMANTIC_COLOR_OPTIONS.map(({ value }) => value),
        },
    },
    parameters: {
        layout: 'padded',
        docs: {
            description: {
                component:
                    'Select the full transaction row to open its edit dialog. The circular badge keeps the transaction category color and icon.',
            },
        },
    },
    args: { onEdit: fn() },
} satisfies Meta<typeof TransactionItem>

export default meta
type Story = StoryObj<typeof meta>

export const Expense: Story = { args: { transaction, sectionColor: 'secondary' } }
export const Income: Story = {
    args: {
        sectionColor: 'success',
        transaction: withTransaction({
            id: 'transaction-income',
            type: 'INCOME',
            amount: 3250,
            merchant: 'Payroll',
            category: {
                id: 'category-salary',
                name: 'Salary',
                icon: 'briefcase-business',
                sectionId: 'income',
            },
            categoryId: 'category-salary',
        }),
    },
}
export const Transfer: Story = {
    args: { transaction: transferTransaction },
}
export const TransferWithNote: Story = {
    args: {
        transaction: {
            ...transferTransaction,
            note: 'Reserve account transfer',
        },
    },
}
export const LongDescription: Story = {
    args: {
        transaction: withTransaction({
            merchant:
                'A very long merchant name with enough words to wrap naturally across a narrow transaction card',
        }),
    },
}
export const LargeAmount: Story = {
    args: { transaction: withTransaction({ amount: 1234567890.12 }) },
}
export const LongAccountName: Story = {
    args: {
        transaction: withTransaction({
            account: {
                id: 'account-chequing',
                name: 'Household chequing account for everyday and recurring expenses',
                isSystem: true,
                color: 'destructive',
                icon: 'wallet',
            },
        }),
    },
}
export const LongCategoryName: Story = {
    args: {
        transaction: withTransaction({
            category: {
                id: 'category-groceries',
                name: 'Household groceries, pantry staples, and weekly meal planning',
                icon: 'shopping-cart',
                sectionId: 'needs',
            },
        }),
    },
}
export const MissingOptionalInformation: Story = {
    args: {
        transaction: withTransaction({
            merchant: null,
            note: null,
            accountId: null,
            account: null,
            categoryId: null,
            category: null,
        }),
    },
}
export const ClickToEdit: Story = { args: { transaction, onEdit: fn() } }
export const MissingCategoryContext: Story = {
    args: {
        transaction: withTransaction({
            categoryId: null,
            category: null,
        }),
        sectionColor: 'secondary',
    },
}

export const Mobile: Story = {
    args: { transaction, sectionColor: 'secondary' },
    render: (args) => (
        <div className="max-w-[320px]">
            <TransactionItem {...args} />
        </div>
    ),
}

export const DarkTheme: Story = {
    args: { transaction, sectionColor: 'secondary' },
    render: (args) => (
        <div className="dark rounded-xl bg-background p-4">
            <TransactionItem {...args} />
        </div>
    ),
}
