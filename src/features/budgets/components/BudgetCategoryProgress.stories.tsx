import type { Meta, StoryObj } from '@storybook/react-vite'
import { fn } from 'storybook/test'

import { createBudget } from '@/test/fixtures/domain'

import { BudgetCategoryProgress } from './BudgetCategoryProgress'

const meta = {
    title: 'Design System/Product/Budgets/Budget Category Progress',
    component: BudgetCategoryProgress,
    tags: ['autodocs'],
    args: {
        onSelect: fn(),
        budget: createBudget({
            amount: 500,
            spent: 175,
            remaining: 325,
            progress: 35,
            isOverBudget: false,
        }),
    },
    render: (args) => (
        <ul className="w-full max-w-32">
            <BudgetCategoryProgress {...args} />
        </ul>
    ),
} satisfies Meta<typeof BudgetCategoryProgress>

export default meta
type Story = StoryObj<typeof meta>

export const PartiallyConsumed: Story = { args: {} }

export const EmptySpending: Story = {
    args: {
        budget: createBudget({
            amount: 500,
            spent: 0,
            remaining: 500,
            progress: 0,
            isOverBudget: false,
        }),
    },
}

export const FullyConsumed: Story = {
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

export const SectionColor: Story = {
    args: {
        budget: createBudget({
            category: {
                ...createBudget().category,
                section: {
                    ...createBudget().category.section,
                    color: 'warning',
                },
            },
        }),
    },
}

export const ZeroBudgetWithoutSpending: Story = {
    args: {
        budget: createBudget({
            amount: 0,
            spent: 0,
            remaining: 0,
            progress: 0,
            isOverBudget: false,
        }),
    },
}

export const ZeroBudgetWithSpending: Story = {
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

export const LongNameAndLargeAmount: Story = {
    args: {
        budget: createBudget({
            amount: 9_999_999_999.99,
            spent: 9_999_999_999.99,
            remaining: 0,
            progress: 100,
            isOverBudget: false,
            category: {
                ...createBudget().category,
                name: 'Household essentials and recurring home maintenance expenses',
            },
        }),
    },
    parameters: { viewport: { defaultViewport: 'smallMobile' } },
}

export const Desktop: Story = {
    args: {},
    render: (args) => (
        <ul className="w-48">
            <BudgetCategoryProgress {...args} />
        </ul>
    ),
    parameters: { viewport: { defaultViewport: 'largeDesktop' } },
}

export const DarkTheme: Story = {
    args: { ...OverBudget.args },
    decorators: [
        (Story) => (
            <div className="dark rounded-md bg-background p-4 text-foreground">
                <Story />
            </div>
        ),
    ],
}
