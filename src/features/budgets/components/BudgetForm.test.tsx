import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'

import BudgetForm from '@/features/budgets/components/BudgetForm'
import type { BudgetFormInput } from '@/features/budgets/schemas/budget.schema'

import {
    createBudget,
    createBudgetSection,
    createCategory,
    createSectionWithCategories,
} from '@/test/fixtures/domain'
import { render } from '@/test/utils/render'

const sections = [createSectionWithCategories()]
const budgetSections = [createBudgetSection()]

describe('BudgetForm', () => {
    it('hides budget month metadata while submitting the captured month with the other form values', async () => {
        const user = userEvent.setup()
        const onSubmit = vi.fn()
        const initialValues: BudgetFormInput = {
            categoryId: '',
            budgetSectionId: 'budget-section-1',
            month: '2026-06',
            amount: '0',
        }
        render(
            <BudgetForm
                sections={sections}
                budgetSections={budgetSections}
                initialValues={initialValues}
                existingBudgets={[]}
                submitLabel="Create budget"
                onSubmit={onSubmit}
            />,
        )

        expect(screen.queryByText('Budget month')).not.toBeInTheDocument()
        expect(screen.queryByLabelText(/^Month$/)).not.toBeInTheDocument()

        await user.click(screen.getByRole('button', { name: /create budget/i }))
        expect(await screen.findByText(/Category is required/i)).toBeInTheDocument()

        await user.click(screen.getByRole('combobox', { name: /category/i }))
        await user.click(await screen.findByRole('option', { name: 'Groceries' }))
        const amount = screen.getByLabelText(/Amount/i)
        await user.clear(amount)
        await user.type(amount, '0')
        await user.click(screen.getByRole('button', { name: /create budget/i }))

        await waitFor(() => {
            expect(onSubmit).toHaveBeenCalledWith({
                categoryId: 'cat-1',
                budgetSectionId: 'budget-section-1',
                month: '2026-06',
                amount: 0,
            })
        })
    })

    it('shows the selected category when editing', () => {
        const category = createCategory()
        const section = createSectionWithCategories([category])
        const initialValues: BudgetFormInput = {
            categoryId: category.id,
            budgetSectionId: 'budget-section-1',
            month: '2026-06',
            amount: '25',
        }

        render(
            <BudgetForm
                sections={[section]}
                budgetSections={budgetSections}
                initialValues={initialValues}
                existingBudgets={[createBudget({ id: 'editing-budget' })]}
                editingBudgetId="editing-budget"
                submitLabel="Save changes"
                onSubmit={vi.fn()}
            />,
        )

        expect(screen.getByRole('combobox', { name: /category/i })).toHaveTextContent('Groceries')
    })

    it('allows categories returned by the API to be selected for new budgets', async () => {
        const user = userEvent.setup()
        const category = createCategory()
        const section = createSectionWithCategories([category])

        render(
            <BudgetForm
                sections={[section]}
                initialValues={{
                    categoryId: '',
                    budgetSectionId: 'budget-section-1',
                    month: '2026-06',
                    amount: '100',
                }}
                budgetSections={budgetSections}
                existingBudgets={[]}
                submitLabel="Create budget"
                onSubmit={vi.fn()}
            />,
        )

        const categoryField = screen.getByRole('combobox', { name: /category/i })
        expect(categoryField).toBeEnabled()
        await user.click(categoryField)
        expect(await screen.findByRole('option', { name: 'Groceries' })).toBeEnabled()
    })

    it('keeps the renamed default category available to budget selection by ID', async () => {
        const user = userEvent.setup()
        const category = createCategory({
            id: 'default-category',
            name: 'Miscellaneous',
            icon: 'banknote',
            isSystem: true,
        })
        const section = createSectionWithCategories([category], {
            name: 'General',
            color: 'info',
            isSystem: true,
        })
        const onSubmit = vi.fn()

        render(
            <BudgetForm
                sections={[section]}
                initialValues={{
                    categoryId: '',
                    budgetSectionId: 'budget-section-1',
                    month: '2026-06',
                    amount: '100',
                }}
                budgetSections={budgetSections}
                existingBudgets={[]}
                submitLabel="Create budget"
                onSubmit={onSubmit}
            />,
        )

        const categoryField = screen.getByRole('combobox', { name: 'Category' })
        await user.click(categoryField)
        const option = await screen.findByRole('option', { name: 'Miscellaneous' })
        expect(option).toBeEnabled()
        expect(option.querySelector('.lucide-banknote')).toBeInTheDocument()
        await user.click(option)
        await user.click(screen.getByRole('button', { name: 'Create budget' }))

        await waitFor(() => {
            expect(onSubmit).toHaveBeenCalledWith({
                categoryId: 'default-category',
                budgetSectionId: 'budget-section-1',
                month: '2026-06',
                amount: 100,
            })
        })
    })

    it('excludes categories already budgeted in another section', async () => {
        const user = userEvent.setup()
        const groceries = createCategory({ id: 'cat-1', name: 'Groceries' })
        const transit = createCategory({ id: 'cat-transit', name: 'Transit' })

        render(
            <BudgetForm
                sections={[createSectionWithCategories([groceries, transit])]}
                initialValues={{
                    categoryId: '',
                    budgetSectionId: 'budget-section-1',
                    month: '2026-06',
                    amount: '100',
                }}
                budgetSections={budgetSections}
                existingBudgets={[
                    createBudget({
                        id: 'groceries-budget',
                        budgetSectionId: 'another-budget-section',
                    }),
                ]}
                submitLabel="Create budget"
                onSubmit={vi.fn()}
            />,
        )

        const categoryField = screen.getByRole('combobox', { name: 'Category' })
        expect(categoryField).toBeEnabled()
        await user.click(categoryField)
        expect(await screen.findByRole('option', { name: 'Transit' })).toBeInTheDocument()
        expect(screen.queryByRole('option', { name: 'Groceries' })).not.toBeInTheDocument()
    })

    it('excludes the edited budget by ID from duplicate checks', () => {
        const currentBudget = createBudget({ id: 'editing-budget' })

        render(
            <BudgetForm
                sections={sections}
                initialValues={{
                    categoryId: 'cat-1',
                    budgetSectionId: 'budget-section-1',
                    month: '2026-06',
                    amount: '100',
                }}
                budgetSections={budgetSections}
                existingBudgets={[currentBudget]}
                editingBudgetId="editing-budget"
                submitLabel="Save changes"
                onSubmit={vi.fn()}
            />,
        )

        expect(screen.getByRole('combobox', { name: 'Category' })).toBeEnabled()
        expect(screen.getByRole('combobox', { name: 'Category' })).toHaveTextContent('Groceries')
    })

    it('keeps category selection enabled during a background budget refetch with cached data', () => {
        render(
            <BudgetForm
                sections={sections}
                initialValues={{
                    categoryId: '',
                    budgetSectionId: 'budget-section-1',
                    month: '2026-06',
                    amount: '100',
                }}
                budgetSections={budgetSections}
                existingBudgets={[]}
                isBudgetsFetching
                submitLabel="Create budget"
                onSubmit={vi.fn()}
            />,
        )

        expect(screen.getByRole('combobox', { name: 'Category' })).toBeEnabled()
    })

    it('shows a retryable error when budget sections cannot load for a move', async () => {
        const user = userEvent.setup()
        const onRetryBudgetSections = vi.fn()
        render(
            <BudgetForm
                sections={sections}
                budgetSections={[
                    {
                        id: 'budget-section-1',
                        name: 'Household',
                        month: '2026-06',
                    },
                ]}
                initialValues={{
                    categoryId: 'cat-1',
                    budgetSectionId: 'budget-section-1',
                    month: '2026-06',
                    amount: '100',
                }}
                existingBudgets={[]}
                allowBudgetSectionChange
                hasBudgetSectionsData={false}
                isBudgetSectionsError
                onRetryBudgetSections={onRetryBudgetSections}
                submitLabel="Save changes"
                onSubmit={vi.fn()}
            />,
        )

        const sectionField = screen.getByRole('combobox', { name: 'Budget section' })
        expect(sectionField).toBeDisabled()
        expect(sectionField).toHaveAccessibleDescription('Could not load budget sections.')
        await user.click(screen.getByRole('button', { name: 'Retry' }))
        expect(onRetryBudgetSections).toHaveBeenCalledOnce()
    })

    it('keeps form controls disabled and prevents repeat submissions while pending', async () => {
        const user = userEvent.setup()
        let finishSubmit: (() => void) | undefined
        const onSubmit = vi.fn(
            () =>
                new Promise<void>((resolve) => {
                    finishSubmit = resolve
                }),
        )
        const initialValues: BudgetFormInput = {
            categoryId: 'cat-1',
            budgetSectionId: 'budget-section-1',
            month: '2026-06',
            amount: '25.50',
        }

        render(
            <BudgetForm
                sections={sections}
                budgetSections={budgetSections}
                initialValues={initialValues}
                existingBudgets={[]}
                submitLabel="Save changes"
                onSubmit={onSubmit}
            />,
        )

        const submitButton = screen.getByRole('button', { name: 'Save changes' })
        await user.click(submitButton)
        await waitFor(() => expect(submitButton).toBeDisabled())

        expect(screen.getByLabelText(/Amount/)).toBeDisabled()
        expect(onSubmit).toHaveBeenCalledTimes(1)

        finishSubmit?.()
        await waitFor(() => expect(submitButton).toBeEnabled())
    })
})
