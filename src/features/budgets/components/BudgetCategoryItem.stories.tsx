import type { Meta, StoryObj } from '@storybook/react-vite'
import { fn } from 'storybook/test'

import { createBudget } from '@/test/fixtures/domain'

import { BudgetCategoryItem } from './BudgetCategoryItem'

const budget = createBudget({
    amount: 650,
    spent: 420,
    remaining: 230,
    progress: 64.6,
    isOverBudget: false,
})

const meta = {
    title: 'Design System/Product/Budgets/Budget Category Item',
    component: BudgetCategoryItem,
    tags: ['autodocs'],
    args: { budget, onEdit: fn() },
    parameters: {
        docs: {
            description: {
                component:
                    'A flat, full-row planning action with a semantic category badge and right-aligned budget amount.',
            },
        },
    },
} satisfies Meta<typeof BudgetCategoryItem>

export default meta
type Story = StoryObj<typeof meta>

export const Planned: Story = {}

export const ReassignedCategoryBudget: Story = {
    args: {
        budget: {
            ...budget,
            category: {
                ...budget.category,
                name: 'Reassigned category with an existing budget',
            },
        },
    },
}

export const LongCategoryName: Story = {
    args: {
        budget: {
            ...budget,
            category: {
                ...budget.category,
                name: 'A very long category name for responsive layout review',
            },
        },
    },
    parameters: { viewport: { defaultViewport: 'smallMobile' } },
}
