import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, userEvent } from 'storybook/test'

import { groupBudgetsBySection } from '@/features/budgets/utils/group-budgets-by-section'

import { createBudget, createBudgetSection } from '@/test/fixtures/domain'

import { BudgetPlanningSummary } from './BudgetPlanningSummary'

const createSummary = (names: string[], amounts: number[] = []) =>
    groupBudgetsBySection(
        names.map((name, index) => {
            const id = `budget-section-${index + 1}`
            const amount = amounts[index] ?? 100 + index * 75
            return createBudget({
                id: `budget-${index + 1}`,
                budgetSectionId: id,
                budgetSection: { id, name, month: '2026-06' },
                amount,
                spent: 0,
                remaining: amount,
                progress: 0,
                category: {
                    ...createBudget().category,
                    id: `category-${index + 1}`,
                    name: `${name} category`,
                },
            })
        }),
    )

const oneSection = createSummary(['Household'])
const twoSections = createSummary(['Needs', 'Wants'])
const summary = createSummary(['Needs', 'Wants', 'Savings'])
const manySections = createSummary([
    'Section 1',
    'Section 2',
    'Section 3',
    'Section 4',
    'Section 5',
    'Section 6',
    'Section 7',
    'Section 8',
])
const zeroSummary = createSummary(['Zero amount'], [0])
const emptySection = groupBudgetsBySection(
    [],
    [createBudgetSection({ id: 'empty-section', name: 'Empty section' })],
)

const meta = {
    title: 'Design System/Product/Budgets/Budget Planning Summary',
    component: BudgetPlanningSummary,
    tags: ['autodocs'],
    args: { sections: summary },
    parameters: {
        docs: {
            description: {
                component:
                    'Summarizes planned monthly spending by section. The chart and percentages use planned budget records only.',
            },
        },
    },
} satisfies Meta<typeof BudgetPlanningSummary>

export default meta
type Story = StoryObj<typeof meta>

export const OneSection: Story = { args: { sections: oneSection } }

export const TwoSections: Story = { args: { sections: twoSections } }

export const MultipleSections: Story = { args: { sections: summary } }

export const Expanded: Story = {
    args: { sections: summary },
    play: async ({ canvas }) => {
        const toggle = canvas.getByRole('button', { name: /Total planned/ })
        await userEvent.click(toggle)
        await expect(toggle).toHaveAttribute('aria-expanded', 'true')
    },
}

export const ManySections: Story = { args: { sections: manySections } }

export const ZeroPlannedAmounts: Story = {
    args: { sections: zeroSummary },
    parameters: { viewport: { defaultViewport: 'smallMobile' } },
}

export const EmptySection: Story = { args: { sections: emptySection } }

export const NoSections: Story = { args: { sections: [] } }

export const LightTheme: Story = {
    args: { sections: summary },
    globals: { theme: 'light' },
}

export const DarkTheme: Story = {
    args: { sections: summary },
    globals: { theme: 'dark' },
}
