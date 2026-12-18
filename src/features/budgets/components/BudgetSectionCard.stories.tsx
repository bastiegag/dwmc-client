import type { Meta, StoryObj } from '@storybook/react-vite'
import { fn } from 'storybook/test'

import { groupBudgetsBySection } from '@/features/budgets/utils/group-budgets-by-section'

import { createBudget, createBudgetSection } from '@/test/fixtures/domain'

import { BudgetSectionCard } from './BudgetSectionCard'

const budgets = [
    createBudget({
        id: 'budget-groceries',
        amount: 650,
        spent: 420,
        remaining: 230,
        progress: 64.6,
        isOverBudget: false,
    }),
    createBudget({
        id: 'budget-transportation',
        amount: 250,
        spent: 275,
        remaining: -25,
        progress: 110,
        isOverBudget: true,
        category: {
            ...createBudget().category,
            id: 'category-transportation',
            name: 'Transportation',
        },
    }),
]
const section = groupBudgetsBySection(budgets)[0]
const emptySection = groupBudgetsBySection(
    [],
    [createBudgetSection({ id: 'section-empty', name: 'Household' })],
)[0]
const historicalCategorySection = groupBudgetsBySection([
    createBudget({
        budgetSectionId: 'section-deleted',
        budgetSection: {
            id: 'section-deleted',
            name: 'Historical categories',
            month: '2026-06',
        },
        category: {
            ...createBudget().category,
            section: { id: 'section-deleted', name: 'Other', color: 'warning' },
        },
    }),
])[0]

const meta = {
    title: 'Design System/Product/Budgets/Budget Section Card',
    component: BudgetSectionCard,
    tags: ['autodocs'],
    args: { onEdit: fn(), onAddCategory: fn(), onEditSection: fn() },
} satisfies Meta<typeof BudgetSectionCard>

export default meta
type Story = StoryObj<typeof meta>

export const PopulatedSection: Story = { args: { section } }

export const ReadOnlySection: Story = {
    args: { section, onEditSection: undefined },
}

export const EmptySection: Story = {
    args: { section: emptySection },
    parameters: { viewport: { defaultViewport: 'smallMobile' } },
}

export const HistoricalCategorySection: Story = { args: { section: historicalCategorySection } }

export const LongSectionAndCategoryNames: Story = {
    args: {
        section: groupBudgetsBySection([
            createBudget({
                category: {
                    ...createBudget().category,
                    name: 'A long category name that still fits comfortably in the section card',
                    section: {
                        id: 'section-long',
                        name: 'Household and everyday essential spending',
                        color: 'secondary',
                    },
                },
            }),
        ])[0],
    },
    parameters: { viewport: { defaultViewport: 'largeMobile' } },
}
