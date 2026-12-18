import type { Meta, StoryObj } from '@storybook/react-vite'
import { fn } from 'storybook/test'

import type { Transaction } from '@/features/transactions/types/transaction.types'

import TransactionList from './TransactionList'

const baseTransaction: Transaction = {
    id: 'transaction-expense',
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

const transactions: Transaction[] = [
    baseTransaction,
    {
        ...baseTransaction,
        id: 'transaction-income',
        type: 'INCOME',
        amount: 3250,
        date: '2026-10-01',
        merchant: 'Payroll',
        categoryId: 'category-salary',
        category: {
            id: 'category-salary',
            name: 'Salary',
            icon: 'briefcase-business',
            sectionId: 'income',
        },
    },
    {
        ...baseTransaction,
        id: 'transaction-transfer',
        type: 'TRANSFER',
        amount: 500,
        merchant: null,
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
            name: 'Savings',
            isSystem: false,
            color: 'success',
            icon: 'piggy-bank',
        },
    },
]

const meta = {
    title: 'Design System/Product/Transactions/Transaction List',
    component: TransactionList,
    tags: ['autodocs'],
    argTypes: {
        sectionColorsById: { control: { type: 'object' } },
    },
    args: {
        transactions,
        sectionColorsById: { needs: 'secondary', income: 'success' },
        onEdit: fn(),
    },
} satisfies Meta<typeof TransactionList>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}
export const FilteredResults: Story = {
    args: { transactions: transactions.filter((transaction) => transaction.type === 'EXPENSE') },
}
export const Empty: Story = { args: { transactions: [] } }
export const Mobile: Story = {
    ...Default,
    render: (args) => (
        <div className="max-w-[320px]">
            <TransactionList {...args} />
        </div>
    ),
}
export const DarkTheme: Story = {
    ...Default,
    render: (args) => (
        <div className="dark rounded-xl bg-background p-4">
            <TransactionList {...args} />
        </div>
    ),
}
