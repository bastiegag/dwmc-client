import type { Meta, StoryObj } from '@storybook/react-vite'
import { fn } from 'storybook/test'

import type { BudgetFormInput } from '@/features/budgets/schemas/budget.schema'
import type { BudgetSection } from '@/features/budgets/types/budget.types'
import type { SectionWithCategories } from '@/features/categories/types'

import { withAppProviders } from '../../../../.storybook/with-app-providers'
import { BudgetForm } from './BudgetForm'

const sections: SectionWithCategories[] = [
    {
        id: 'section-needs',
        name: 'Needs',
        color: 'secondary',
        isSystem: false,
        createdAt: '2026-01-01T00:00:00.000Z',
        updatedAt: '2026-01-01T00:00:00.000Z',
        categories: [
            {
                id: 'category-groceries',
                name: 'Groceries',
                icon: 'shopping-cart',
                sectionId: 'section-needs',
                isSystem: false,
                createdAt: '2026-01-01T00:00:00.000Z',
                updatedAt: '2026-01-01T00:00:00.000Z',
            },
        ],
    },
]

const budgetSections: Pick<BudgetSection, 'id' | 'name' | 'month'>[] = [
    { id: 'budget-section-household', name: 'Household', month: '2026-06' },
]

const editValues: BudgetFormInput = {
    categoryId: 'category-groceries',
    budgetSectionId: 'budget-section-household',
    month: '2026-06',
    amount: '600',
}

const createValues: BudgetFormInput = {
    categoryId: '',
    budgetSectionId: 'budget-section-household',
    month: '2026-06',
    amount: '0',
}

const meta = {
    title: 'Design System/Product/Budgets/Budget Form',
    component: BudgetForm,
    tags: ['autodocs'],
    decorators: [withAppProviders],
    args: {
        sections,
        budgetSections,
        initialValues: createValues,
        existingBudgets: [],
        submitLabel: 'Create budget',
        onSubmit: fn(),
    },
    parameters: {
        docs: {
            description: {
                component:
                    'Creates and edits monthly category budgets under independent budget sections using standard decimal-safe form fields. The budget month comes from the page selection and remains part of the submitted values without being shown as redundant metadata.',
            },
        },
    },
} satisfies Meta<typeof BudgetForm>

export default meta
type Story = StoryObj<typeof meta>

export const Create: Story = { args: {} }

export const Edit: Story = {
    args: {
        initialValues: editValues,
        submitLabel: 'Save changes',
        allowBudgetSectionChange: true,
    },
}

export const ValidationErrors: Story = {
    play: async ({ canvas, userEvent }) => {
        await userEvent.click(canvas.getByRole('button', { name: 'Create budget' }))
    },
}

export const Pending: Story = { args: { isPending: true } }

export const ServerError: Story = {
    args: { errorMessage: 'A budget already exists for this category and month.' },
}

export const ProtectedUncategorized: Story = {
    args: {
        sections: [
            {
                id: 'section-other',
                name: 'Other',
                color: 'secondary',
                isSystem: true,
                createdAt: '2026-01-01T00:00:00.000Z',
                updatedAt: '2026-01-01T00:00:00.000Z',
                categories: [
                    {
                        id: 'category-uncategorized',
                        name: 'Uncategorized',
                        icon: 'coins',
                        sectionId: 'section-other',
                        isSystem: true,
                        createdAt: '2026-01-01T00:00:00.000Z',
                        updatedAt: '2026-01-01T00:00:00.000Z',
                    },
                ],
            },
        ],
        initialValues: {
            categoryId: 'category-uncategorized',
            budgetSectionId: 'budget-section-household',
            month: '2026-06',
            amount: '25.50',
        },
        submitLabel: 'Save changes',
    },
}

export const CachedBudgetDataDuringRefetch: Story = {
    args: {
        existingBudgets: [],
        isBudgetsFetching: true,
    },
}
