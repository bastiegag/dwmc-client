import type { Meta, StoryObj } from '@storybook/react-vite'

import { TransactionExpenseBreakdown } from './TransactionExpenseBreakdown'

const meta = {
    title: 'Design System/Product/Transactions/Overview/Expense Breakdown',
    component: TransactionExpenseBreakdown,
    tags: ['autodocs'],
    parameters: {
        docs: {
            description: {
                component:
                    'Shows category expense totals and their share of matching expenses, preserving usable fallbacks when category metadata is unavailable.',
            },
        },
    },
} satisfies Meta<typeof TransactionExpenseBreakdown>

export default meta
type Story = StoryObj<typeof meta>

export const Typical: Story = {
    args: {
        items: [
            {
                categoryId: 'groceries',
                name: 'Groceries',
                icon: 'shopping-cart',
                section: { id: 'living', name: 'Living', color: 'success' },
                total: 680,
                transactionCount: 12,
                percentage: 54.4,
            },
            {
                categoryId: 'restaurants',
                name: 'Restaurants',
                icon: 'utensils',
                section: { id: 'living', name: 'Living', color: 'success' },
                total: 570,
                transactionCount: 8,
                percentage: 45.6,
            },
        ],
    },
}

export const LongNamesLargeAmountsAndMissingMetadata: Story = {
    args: {
        items: [
            {
                categoryId: 'long-category',
                name: 'Household purchases, home maintenance, and seasonal supplies',
                icon: 'shopping-cart',
                section: { id: 'home', name: 'Home and recurring household costs', color: 'info' },
                total: 9_999_999_999.99,
                transactionCount: 88,
                percentage: 99.99,
            },
            {
                categoryId: null,
                name: null,
                icon: null,
                section: null,
                total: 1,
                transactionCount: 1,
                percentage: 0.01,
            },
        ],
    },
}

export const Empty: Story = {
    args: { items: [] },
}
