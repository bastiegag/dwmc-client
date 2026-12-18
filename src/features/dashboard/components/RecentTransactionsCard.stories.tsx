import { MemoryRouter } from 'react-router-dom'

import type { Meta, StoryObj } from '@storybook/react-vite'
import { fn } from 'storybook/test'

import { RecentTransactionsCard } from './RecentTransactionsCard'

const meta = {
    title: 'Design System/Product/Dashboard/Recent Transactions Card',
    component: RecentTransactionsCard,
    tags: ['autodocs'],
    args: { onEdit: fn(), month: '2026-11' },
    argTypes: {
        sectionColorsById: { control: { type: 'object' } },
    },
    decorators: [
        (Story) => (
            <MemoryRouter initialEntries={['/dashboard?month=2026-05']}>
                <Story />
            </MemoryRouter>
        ),
    ],
    parameters: {
        docs: {
            description: {
                component:
                    "Shows recent transactions from the Dashboard's current-month summary. The View all link opens History for that month, independent of stale Dashboard URL parameters.",
            },
        },
    },
} satisfies Meta<typeof RecentTransactionsCard>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
    args: {
        sectionColorsById: { needs: 'secondary', income: 'success' },
        transactions: [
            {
                id: 'transaction-groceries',
                type: 'EXPENSE',
                amount: 45.5,
                date: '2026-06-30T12:00:00.000Z',
                merchant: 'Grocery Store',
                note: null,
                accountId: 'account-chequing',
                categoryId: 'category-groceries',
                account: {
                    id: 'account-chequing',
                    name: 'Household account',
                    isSystem: true,
                    color: 'primary',
                    icon: 'wallet',
                },
                category: {
                    id: 'category-groceries',
                    name: 'Groceries',
                    icon: 'shopping-bag',
                    sectionId: 'needs',
                },
            },
            {
                id: 'transaction-income',
                type: 'INCOME',
                amount: 3200,
                date: '2026-06-15T12:00:00.000Z',
                merchant: null,
                note: 'Monthly salary',
                accountId: 'account-chequing',
                categoryId: 'category-salary',
                account: {
                    id: 'account-chequing',
                    name: 'Household account',
                    isSystem: true,
                    color: 'primary',
                    icon: 'wallet',
                },
                category: {
                    id: 'category-salary',
                    name: 'Salary',
                    icon: 'briefcase-business',
                    sectionId: 'income',
                },
            },
        ],
    },
}

export const Empty: Story = { args: { transactions: [] } }

export const MissingCategory: Story = {
    args: {
        transactions: [
            {
                id: 'transaction-uncategorized',
                type: 'EXPENSE',
                amount: 25,
                date: '2026-06-02',
                merchant: 'Corner store',
                note: null,
                accountId: 'account-chequing',
                categoryId: 'category-unavailable',
            },
        ],
    },
}

export const TransferAndMissingDescriptions: Story = {
    args: {
        transactions: [
            {
                id: 'transaction-transfer',
                type: 'TRANSFER',
                amount: 500,
                date: '2026-06-20T12:00:00.000Z',
                merchant: null,
                note: null,
                accountId: 'account-chequing',
                categoryId: null,
                account: {
                    id: 'account-chequing',
                    name: 'Household account',
                    isSystem: true,
                    color: 'primary',
                    icon: 'wallet',
                },
                category: null,
            },
            {
                id: 'transaction-transfer-note',
                type: 'TRANSFER',
                amount: 200,
                date: '2026-06-18T12:00:00.000Z',
                merchant: null,
                note: 'Move savings to reserve',
                accountId: null,
                categoryId: null,
                account: null,
                category: null,
            },
            {
                id: 'transaction-no-description',
                type: 'EXPENSE',
                amount: 25,
                date: '2026-06-12T12:00:00.000Z',
                merchant: ' \t ',
                note: '',
                accountId: null,
                categoryId: null,
                account: null,
                category: null,
            },
        ],
    },
}

export const Mobile: Story = {
    ...Default,
    render: (args) => (
        <div className="max-w-[320px]">
            <RecentTransactionsCard {...args} />
        </div>
    ),
}

export const DarkTheme: Story = {
    ...Default,
    render: (args) => (
        <div className="dark rounded-xl bg-background p-4">
            <RecentTransactionsCard {...args} />
        </div>
    ),
}
