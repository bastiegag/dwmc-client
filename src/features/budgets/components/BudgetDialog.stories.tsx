import { useState } from 'react'

import type { Meta, StoryObj } from '@storybook/react-vite'
import { waitFor } from '@testing-library/react'
import { expect, fn, userEvent, within } from 'storybook/test'

import type { BudgetFormInput } from '@/features/budgets/schemas/budget.schema'
import type { BudgetSection } from '@/features/budgets/types/budget.types'
import type { SectionWithCategories } from '@/features/categories/types'

import { withAppProviders } from '../../../../.storybook/with-app-providers'
import { BudgetDialog } from './BudgetDialog'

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

const meta = {
    title: 'Design System/Product/Budgets/Budget Dialog',
    component: BudgetDialog,
    tags: ['autodocs'],
    decorators: [withAppProviders],
    parameters: {
        docs: {
            description: {
                component:
                    'Responsive budget form drawer: a swipeable bottom sheet on mobile and a centered dialog on desktop. Failed saves remain open; pending saves prevent dismissal.',
            },
        },
    },
    args: {
        open: true,
        mode: 'create',
        sections,
        budgetSections,
        defaultMonth: '2026-06',
        onOpenChange: fn(),
        onSubmit: fn(),
    },
} satisfies Meta<typeof BudgetDialog>

export default meta
type Story = StoryObj<typeof meta>

export const Create: Story = {
    args: {},
    parameters: { viewport: { defaultViewport: 'smallMobile' } },
}

export const Edit: Story = {
    args: {
        mode: 'edit',
        initialValues: editValues,
        categoryName: 'Groceries',
        budgetSectionName: 'Household',
        onDelete: fn(),
    },
    parameters: { viewport: { defaultViewport: 'desktop' } },
}

export const MobileEdit: Story = {
    args: {
        mode: 'edit',
        initialValues: editValues,
        categoryName: 'Groceries',
        budgetSectionName: 'Household',
    },
    parameters: { viewport: { defaultViewport: 'smallMobile' } },
}

export const DeleteConfirmation: Story = {
    args: {
        mode: 'edit',
        initialValues: editValues,
        categoryName: 'Groceries',
        budgetSectionName: 'Household',
        onDelete: fn(),
    },
    play: async () => {
        const canvas = within(document.body)
        await userEvent.click(canvas.getByRole('button', { name: 'Delete budget' }))
        await waitFor(() =>
            expect(canvas.getByRole('alertdialog', { name: 'Delete budget?' })).toBeVisible(),
        )
    },
}

export const Controlled: Story = {
    render: function ControlledRender() {
        const [open, setOpen] = useState(true)

        return (
            <>
                <button type="button" onClick={() => setOpen(true)}>
                    Open budget dialog
                </button>
                <BudgetDialog
                    open={open}
                    mode="create"
                    sections={sections}
                    budgetSections={budgetSections}
                    defaultMonth="2026-06"
                    onOpenChange={setOpen}
                    onSubmit={fn()}
                />
            </>
        )
    },
}

export const Pending: Story = {
    args: { isPending: true },
    play: async () => {
        const canvas = within(document.body)
        await userEvent.keyboard('{Escape}')
        await expect(canvas.getByRole('dialog', { name: 'New Budget' })).toBeVisible()
        await expect(canvas.getByRole('button', { name: 'Close budget dialog' })).toBeDisabled()
    },
}

export const Error: Story = {
    args: { errorMessage: 'A budget already exists for this category and month.' },
}

export const ValidationErrors: Story = {
    args: {},
    play: async () => {
        const canvas = within(document.body)
        await waitFor(() =>
            expect(canvas.getByRole('button', { name: 'Create budget' })).toBeEnabled(),
        )
        await userEvent.click(canvas.getByRole('button', { name: 'Create budget' }))
        await canvas.findAllByRole('alert')
    },
    parameters: { viewport: { defaultViewport: 'smallMobile' } },
}
