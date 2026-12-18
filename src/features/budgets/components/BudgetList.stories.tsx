import type { Meta, StoryObj } from '@storybook/react-vite'
import { fn } from 'storybook/test'

import { QueryState } from '@/components/feedback'
import { Alert } from '@/components/ui'

import { groupBudgetsBySection } from '@/features/budgets/utils/group-budgets-by-section'

import { createBudget, createBudgetSection } from '@/test/fixtures/domain'

import { BudgetList } from './BudgetList'

const budgets = [
    createBudget({
        id: 'budget-groceries',
        amount: 500,
        spent: 325,
        remaining: 175,
        progress: 65,
        budgetSectionId: 'budget-section-needs',
        budgetSection: {
            id: 'budget-section-needs',
            name: 'Needs',
            month: '2026-06',
        },
        category: {
            ...createBudget().category,
            section: { id: 'section-needs', name: 'Needs', color: 'secondary' },
        },
    }),
    createBudget({
        id: 'budget-transportation',
        amount: 250,
        spent: 275,
        remaining: -25,
        progress: 110,
        isOverBudget: true,
        transactionCount: 12,
        budgetSectionId: 'budget-section-needs',
        budgetSection: {
            id: 'budget-section-needs',
            name: 'Needs',
            month: '2026-06',
        },
        category: {
            ...createBudget().category,
            id: 'category-transportation',
            name: 'Transportation',
            section: { id: 'section-needs', name: 'Needs', color: 'secondary' },
        },
    }),
    createBudget({
        id: 'budget-dining',
        amount: 150,
        spent: 75,
        remaining: 75,
        progress: 50,
        budgetSectionId: 'budget-section-wants',
        budgetSection: {
            id: 'budget-section-wants',
            name: 'Wants',
            month: '2026-06',
        },
        category: {
            ...createBudget().category,
            id: 'category-dining',
            name: 'Dining out',
            section: { id: 'section-wants', name: 'Wants', color: 'warning' },
        },
    }),
]
const sections = groupBudgetsBySection(budgets)
const withEmptySections = groupBudgetsBySection(budgets, [
    createBudgetSection({ id: 'section-empty', name: 'Household' }),
])
const otherBudget = createBudget({
    budgetSectionId: 'section-other',
    budgetSection: {
        id: 'section-other',
        name: 'Other expenses',
        month: '2026-06',
    },
    category: {
        ...createBudget().category,
        section: { id: 'section-other', name: 'Other', color: 'warning' },
    },
})
const otherSection = createBudgetSection({
    id: 'section-other',
    name: 'Other expenses',
})

const meta = {
    title: 'Design System/Product/Budgets/Budget List',
    component: BudgetList,
    tags: ['autodocs'],
} satisfies Meta<typeof BudgetList>

export default meta
type Story = StoryObj<typeof meta>

export const GroupedBudgets: Story = {
    args: {
        sections,
        view: 'plan',
        onEdit: fn(),
        onAddCategory: fn(),
        onEditSection: fn(),
    },
}

export const RemainingView: Story = {
    args: { sections, view: 'remaining', onSelectBudget: fn() },
}

export const EmptySections: Story = {
    args: {
        sections: withEmptySections,
        view: 'plan',
        onEdit: fn(),
        onAddCategory: fn(),
        onEditSection: fn(),
    },
    parameters: { viewport: { defaultViewport: 'smallMobile' } },
}

export const OtherCategorySection: Story = {
    args: {
        sections: groupBudgetsBySection([otherBudget], [otherSection]),
        view: 'plan',
        onEdit: fn(),
        onAddCategory: fn(),
        onEditSection: fn(),
    },
}

export const Loading: Story = {
    args: {
        sections,
        view: 'plan',
        onEdit: fn(),
        onAddCategory: fn(),
    },
    render: () => (
        <QueryState
            isLoading
            isError={false}
            loadingLabel="Loading budgets"
            errorTitle="Could not load budgets"
            fallbackErrorMessage="Please refresh and try again."
        />
    ),
}

export const Error: Story = {
    args: {
        sections,
        view: 'plan',
        onEdit: fn(),
        onAddCategory: fn(),
    },
    render: () => (
        <QueryState
            isLoading={false}
            isError
            loadingLabel="Loading budgets"
            errorTitle="Could not load budgets"
            errorMessage="The budget list could not be loaded."
            fallbackErrorMessage="Please refresh and try again."
            onRetry={fn()}
        />
    ),
}

export const BackgroundRefreshError: Story = {
    args: {
        sections,
        view: 'plan',
        onEdit: fn(),
        onAddCategory: fn(),
    },
    render: () => (
        <div className="space-y-4">
            <Alert
                variant="warning"
                role="status"
                title="Budget list refresh failed"
                description="Previously loaded budgets are still shown."
                action={{ label: 'Retry', onClick: fn() }}
            />
            <BudgetList
                sections={sections}
                view="plan"
                onEdit={fn()}
                onAddCategory={fn()}
                onEditSection={fn()}
            />
        </div>
    ),
}
