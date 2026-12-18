import type { Meta, StoryObj } from '@storybook/react-vite'
import { fn } from 'storybook/test'

import { createBudget } from '@/test/fixtures/domain'

import { BudgetCategoryDetailsDialog } from './BudgetCategoryDetailsDialog'

const meta = {
    title: 'Design System/Product/Budgets/Budget Category Details Dialog',
    component: BudgetCategoryDetailsDialog,
    tags: ['autodocs'],
    args: {
        budget: createBudget({
            amount: 500,
            spent: 300,
            remaining: 200,
            progress: 60,
            isOverBudget: false,
        }),
        onOpenChange: fn(),
    },
} satisfies Meta<typeof BudgetCategoryDetailsDialog>

export default meta
type Story = StoryObj<typeof meta>

export const Standard: Story = {}

export const FullySpent: Story = {
    args: {
        budget: createBudget({
            amount: 500,
            spent: 500,
            remaining: 0,
            progress: 100,
            isOverBudget: false,
        }),
    },
}

export const OverBudget: Story = {
    args: {
        budget: createBudget({
            amount: 500,
            spent: 575,
            remaining: -75,
            progress: 115,
            isOverBudget: true,
        }),
    },
}

export const ZeroBudget: Story = {
    args: {
        budget: createBudget({
            amount: 0,
            spent: 25,
            remaining: -25,
            progress: 100,
            isOverBudget: true,
        }),
    },
}

export const Mobile: Story = {
    parameters: { viewport: { defaultViewport: 'smallMobile' } },
}

export const Desktop: Story = {
    parameters: { viewport: { defaultViewport: 'desktop' } },
}
