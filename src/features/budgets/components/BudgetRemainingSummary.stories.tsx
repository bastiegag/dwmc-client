import type { Meta, StoryObj } from '@storybook/react-vite'

import { groupBudgetsBySection } from '@/features/budgets/utils/group-budgets-by-section'

import { createBudget } from '@/test/fixtures/domain'

import { BudgetRemainingSummary } from './BudgetRemainingSummary'

const withinBudget = groupBudgetsBySection([
    createBudget({
        id: 'budget-groceries',
        amount: 650,
        spent: 420,
        remaining: 230,
        progress: 64.6,
        isOverBudget: false,
    }),
    createBudget({
        id: 'budget-transport',
        amount: 250,
        spent: 200,
        remaining: 50,
        progress: 80,
        isOverBudget: false,
        category: {
            ...createBudget().category,
            id: 'category-transport',
            name: 'Transportation',
        },
    }),
])
const overBudget = groupBudgetsBySection([
    createBudget({
        amount: 500,
        spent: 575,
        remaining: -75,
        progress: 115,
        isOverBudget: true,
    }),
])
const zeroPlanned = groupBudgetsBySection([
    createBudget({
        amount: 0,
        spent: 35,
        remaining: -35,
        progress: 100,
        isOverBudget: true,
    }),
])
const weightedUsage = groupBudgetsBySection([
    createBudget({
        id: 'budget-weighted-a',
        amount: 100,
        spent: 100,
        remaining: 0,
        progress: 100,
        isOverBudget: false,
    }),
    createBudget({
        id: 'budget-weighted-b',
        amount: 300,
        spent: 0,
        remaining: 300,
        progress: 0,
        isOverBudget: false,
        category: {
            ...createBudget().category,
            id: 'category-weighted-b',
            name: 'Utilities',
        },
    }),
])

const meta = {
    title: 'Design System/Product/Budgets/Budget Remaining Summary',
    component: BudgetRemainingSummary,
    tags: ['autodocs'],
    args: { sections: withinBudget },
} satisfies Meta<typeof BudgetRemainingSummary>

export default meta
type Story = StoryObj<typeof meta>

export const WithinBudget: Story = { args: { sections: withinBudget } }

export const OverBudget: Story = {
    args: { sections: overBudget },
    parameters: { viewport: { defaultViewport: 'smallMobile' } },
}

export const ZeroPlannedBudget: Story = { args: { sections: zeroPlanned } }

export const NoBudgets: Story = { args: { sections: [] } }

export const WeightedUsage: Story = { args: { sections: weightedUsage } }

export const DarkTheme: Story = {
    args: { sections: overBudget },
    decorators: [
        (Story) => (
            <div className="dark rounded-md bg-background p-4 text-foreground">
                <Story />
            </div>
        ),
    ],
}
