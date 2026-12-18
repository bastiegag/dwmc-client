import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, fn, userEvent, within } from 'storybook/test'

import type { Account } from '@/features/accounts/types'
import type { SectionWithCategories } from '@/features/categories/types'
import type { TransactionFormValues } from '@/features/transactions/schemas/transaction.schema'

import TransactionForm from './TransactionForm'

const accounts: Account[] = [
    {
        id: 'account-chequing',
        name: 'Household account',
        isSystem: true,
        currentBalance: 1200,
        goal: null,
        color: 'destructive',
        icon: 'wallet',
        createdAt: '2026-10-01T00:00:00.000Z',
        updatedAt: '2026-10-01T00:00:00.000Z',
    },
    {
        id: 'account-savings',
        name: 'Savings',
        isSystem: false,
        currentBalance: 4000,
        goal: 6000,
        color: 'success',
        icon: 'piggy-bank',
        createdAt: '2026-10-01T00:00:00.000Z',
        updatedAt: '2026-10-01T00:00:00.000Z',
    },
]

const sections: SectionWithCategories[] = [
    {
        id: 'section-other',
        name: 'Other',
        color: 'secondary',
        isSystem: true,
        createdAt: '2026-10-01T00:00:00.000Z',
        updatedAt: '2026-10-01T00:00:00.000Z',
        categories: [
            {
                id: 'category-uncategorized',
                name: 'Uncategorized',
                icon: 'coins',
                sectionId: 'section-other',
                isSystem: true,
                createdAt: '2026-10-01T00:00:00.000Z',
                updatedAt: '2026-10-01T00:00:00.000Z',
            },
        ],
    },
    {
        id: 'section-needs',
        name: 'Needs',
        color: 'destructive',
        isSystem: false,
        createdAt: '2026-10-01T00:00:00.000Z',
        updatedAt: '2026-10-01T00:00:00.000Z',
        categories: [
            {
                id: 'category-groceries',
                name: 'Groceries',
                icon: 'shopping-cart',
                sectionId: 'section-needs',
                isSystem: false,
                createdAt: '2026-10-01T00:00:00.000Z',
                updatedAt: '2026-10-01T00:00:00.000Z',
            },
        ],
    },
]

const values = (overrides: Partial<TransactionFormValues> = {}): TransactionFormValues => ({
    type: 'EXPENSE',
    amount: 0,
    date: '2026-10-15',
    accountId: null,
    fromAccountId: null,
    toAccountId: null,
    categoryId: null,
    merchant: null,
    note: null,
    ...overrides,
})

const meta = {
    title: 'Design System/Product/Transactions/Transaction Form',
    component: TransactionForm,
    tags: ['autodocs'],
    args: {
        mode: 'create',
        accounts,
        sections,
        onSubmit: fn(),
    },
} satisfies Meta<typeof TransactionForm>

export default meta
type Story = StoryObj<typeof meta>

export const CreateExpense: Story = { args: { mode: 'create', initialValues: values() } }
export const CreateIncome: Story = {
    args: { mode: 'create', initialValues: values({ type: 'INCOME' }) },
}
export const CreateTransfer: Story = {
    args: {
        mode: 'create',
        initialValues: values({
            type: 'TRANSFER',
            accountId: null,
            fromAccountId: 'account-chequing',
            toAccountId: 'account-savings',
        }),
    },
}
export const Edit: Story = {
    args: {
        mode: 'edit',
        initialValues: values({
            amount: 84.32,
            accountId: 'account-chequing',
            categoryId: 'category-groceries',
            merchant: 'Neighbourhood Market',
        }),
    },
}
export const ValidationErrors: Story = {
    args: {
        mode: 'create',
        initialValues: values({
            type: 'TRANSFER',
            amount: 0,
            fromAccountId: 'account-chequing',
            toAccountId: 'account-chequing',
        }),
    },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement.ownerDocument.body)
        await userEvent.click(canvas.getByRole('button', { name: 'Save' }))
        await expect(canvas.getByText('Amount must be greater than 0')).toBeInTheDocument()
        await expect(canvas.getByText('From and To accounts must be different')).toBeInTheDocument()
    },
}
export const Pending: Story = {
    args: { mode: 'create', initialValues: values(), isPending: true },
}
export const ServerError: Story = {
    args: {
        mode: 'create',
        initialValues: values(),
        errorMessage: 'Unable to save transaction. Please try again.',
    },
}
export const LongValues: Story = {
    args: {
        mode: 'create',
        initialValues: values({
            amount: 123456789.99,
            accountId: 'account-chequing',
            merchant: 'A very long merchant name for a transaction',
            note: 'A detailed note with a long value that should remain usable on a smaller screen.',
        }),
    },
}
export const MobileExpense: Story = {
    args: {
        mode: 'edit',
        initialValues: values({
            amount: 84.32,
            accountId: 'account-chequing',
            categoryId: 'category-groceries',
            merchant: 'Neighbourhood Market',
        }),
    },
    parameters: { viewport: { defaultViewport: 'smallMobile' } },
}
export const MobileTransfer: Story = {
    args: {
        mode: 'create',
        initialValues: values({
            type: 'TRANSFER',
            amount: 350,
            accountId: null,
            fromAccountId: 'account-chequing',
            toAccountId: 'account-savings',
        }),
    },
    parameters: { viewport: { defaultViewport: 'smallMobile' } },
}
export const DarkTheme: Story = {
    args: {
        initialValues: values({
            amount: 84.32,
            accountId: 'account-chequing',
            categoryId: 'category-groceries',
        }),
    },
    decorators: [
        (Story) => (
            <div className="dark min-h-screen bg-background p-4">
                <Story />
            </div>
        ),
    ],
}
