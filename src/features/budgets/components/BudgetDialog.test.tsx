import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { BudgetDialog } from '@/features/budgets/components/BudgetDialog'
import type { BudgetFormInput } from '@/features/budgets/schemas/budget.schema'

import { createBudgetSection, createSectionWithCategories } from '@/test/fixtures/domain'
import { render, screen, waitFor, within } from '@/test/utils/render'

const sections = [createSectionWithCategories()]
const budgetSections = [createBudgetSection()]

describe('BudgetDialog', () => {
    beforeEach(() => {
        vi.stubEnv('VITE_API_URL', 'http://localhost:8787')
    })

    it('does not show the selected create month as visible metadata', () => {
        render(
            <BudgetDialog
                open
                mode="create"
                sections={sections}
                budgetSections={budgetSections}
                defaultMonth="2026-06"
                onOpenChange={vi.fn()}
                onSubmit={vi.fn()}
            />,
        )

        expect(screen.getByRole('dialog', { name: 'New Budget' })).toBeInTheDocument()
        expect(screen.queryByText('Budget month')).not.toBeInTheDocument()
        expect(screen.queryByLabelText(/^Month$/)).not.toBeInTheDocument()
    })

    it('uses the category name as the edit title and presents server errors accessibly', () => {
        const initialValues: BudgetFormInput = {
            categoryId: 'cat-1',
            budgetSectionId: 'budget-section-1',
            month: '2026-05',
            amount: '125.50',
        }

        render(
            <BudgetDialog
                open
                mode="edit"
                sections={sections}
                budgetSections={budgetSections}
                defaultMonth="2026-06"
                initialValues={initialValues}
                categoryName="Groceries"
                errorMessage="A budget already exists for this category and month."
                onOpenChange={vi.fn()}
                onSubmit={vi.fn()}
            />,
        )

        expect(screen.getByRole('dialog', { name: 'Groceries — Household' })).toBeInTheDocument()
        expect(screen.queryByText('Budget month')).not.toBeInTheDocument()
        expect(screen.queryByLabelText(/^Month$/)).not.toBeInTheDocument()
        expect(screen.getByLabelText<HTMLInputElement>(/Amount/).value).toContain('125')
        expect(screen.getByRole('alert')).toHaveTextContent(
            'A budget already exists for this category and month.',
        )
    })

    it('updates the section context when an edit is reassigned', async () => {
        const user = userEvent.setup()
        render(
            <BudgetDialog
                open
                mode="edit"
                sections={sections}
                budgetSections={[
                    ...budgetSections,
                    { id: 'budget-section-2', name: 'Transport', month: '2026-06' },
                ]}
                defaultMonth="2026-06"
                initialValues={{
                    categoryId: 'cat-1',
                    budgetSectionId: 'budget-section-1',
                    month: '2026-06',
                    amount: '125',
                }}
                categoryName="Groceries"
                onOpenChange={vi.fn()}
                onSubmit={vi.fn()}
            />,
        )

        expect(screen.getByRole('dialog')).toHaveAccessibleName('Groceries — Household')
        await user.click(screen.getByRole('combobox', { name: 'Budget section' }))
        await user.click(await screen.findByRole('option', { name: 'Transport' }))
        expect(screen.getByRole('dialog')).toHaveAccessibleName('Groceries — Transport')
    })

    it('offers delete confirmation only in edit mode and reports delete errors in place', async () => {
        const user = userEvent.setup()
        const onDelete = vi.fn().mockRejectedValue(new Error('Delete denied'))
        const initialValues: BudgetFormInput = {
            categoryId: 'cat-1',
            budgetSectionId: 'budget-section-1',
            month: '2026-05',
            amount: '125.50',
        }
        const { rerender } = render(
            <BudgetDialog
                open
                mode="edit"
                sections={sections}
                budgetSections={budgetSections}
                defaultMonth="2026-05"
                initialValues={initialValues}
                categoryName="Groceries"
                onOpenChange={vi.fn()}
                onSubmit={vi.fn()}
                onDelete={onDelete}
            />,
        )

        await user.click(screen.getByRole('button', { name: 'Delete budget' }))
        const confirmation = screen.getByRole('alertdialog', { name: 'Delete budget?' })
        await user.click(within(confirmation).getByRole('button', { name: 'Delete budget' }))
        expect(await within(confirmation).findByRole('alert')).toHaveTextContent('Delete denied')
        await user.click(within(confirmation).getByRole('button', { name: 'Cancel' }))
        expect(screen.getByRole('dialog', { name: 'Groceries — Household' })).toBeInTheDocument()

        rerender(
            <BudgetDialog
                open
                mode="create"
                sections={sections}
                budgetSections={budgetSections}
                defaultMonth="2026-06"
                onOpenChange={vi.fn()}
                onSubmit={vi.fn()}
            />,
        )
        await waitFor(() =>
            expect(screen.queryByRole('button', { name: 'Delete budget' })).not.toBeInTheDocument(),
        )
    })

    it('prevents dismissal while a save is pending', async () => {
        const user = userEvent.setup()
        const onOpenChange = vi.fn()

        render(
            <BudgetDialog
                open
                mode="create"
                sections={sections}
                budgetSections={budgetSections}
                defaultMonth="2026-06"
                isPending
                onOpenChange={onOpenChange}
                onSubmit={vi.fn()}
            />,
        )

        expect(screen.getByLabelText(/Amount/)).toBeDisabled()
        expect(screen.getByRole('button', { name: 'Close budget dialog' })).toBeDisabled()
        await user.keyboard('{Escape}')
        await user.click(document.body)

        expect(screen.getByRole('dialog', { name: 'New Budget' })).toBeInTheDocument()
        expect(onOpenChange).not.toHaveBeenCalled()
    })
})
