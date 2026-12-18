import type { Meta, StoryObj } from '@storybook/react-vite'
import { fn } from 'storybook/test'

import { groupBudgetsBySection } from '@/features/budgets/utils/group-budgets-by-section'

import { createBudget, createBudgetSection } from '@/test/fixtures/domain'

import { BudgetRemainingSectionCard } from './BudgetRemainingSectionCard'

const section = groupBudgetsBySection([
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
        spent: 275,
        remaining: -25,
        progress: 110,
        isOverBudget: true,
        category: {
            ...createBudget().category,
            id: 'category-transport',
            name: 'Transportation',
        },
    }),
])[0]
const emptySection = groupBudgetsBySection(
    [],
    [createBudgetSection({ id: 'section-empty', name: 'Household' })],
)[0]
const longSection = groupBudgetsBySection([
    createBudget({
        category: {
            ...createBudget().category,
            name: 'Household essentials and recurring home maintenance expenses',
            section: {
                id: 'section-long',
                name: 'Household and everyday essential spending',
                color: 'secondary',
            },
        },
    }),
])[0]

const meta = {
    title: 'Design System/Product/Budgets/Budget Remaining Section Card',
    component: BudgetRemainingSectionCard,
    tags: ['autodocs'],
    args: { onSelectBudget: fn() },
} satisfies Meta<typeof BudgetRemainingSectionCard>

export default meta
type Story = StoryObj<typeof meta>

export const PopulatedSection: Story = { args: { section } }

export const EmptySection: Story = {
    args: { section: emptySection },
    parameters: { viewport: { defaultViewport: 'smallMobile' } },
}

export const LongNames: Story = {
    args: { section: longSection },
    parameters: { viewport: { defaultViewport: 'largeMobile' } },
}

export const DarkTheme: Story = {
    args: { section },
    decorators: [
        (Story) => (
            <div className="dark rounded-md bg-background p-4 text-foreground">
                <Story />
            </div>
        ),
    ],
}
