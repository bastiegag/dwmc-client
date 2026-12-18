import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'

import { groupBudgetsBySection } from '@/features/budgets/utils/group-budgets-by-section'

import { createBudget, createBudgetSection } from '@/test/fixtures/domain'
import { render, screen } from '@/test/utils/render'

import { BudgetSectionCard } from './BudgetSectionCard'

describe('BudgetSectionCard', () => {
    it('renders one flat section card with simplified headers and category rows', () => {
        const budgets = [
            createBudget({
                amount: 0.1,
                spent: 0,
                remaining: 0.1,
                progress: 0,
                budgetSection: {
                    id: 'budget-section-1',
                    name: 'Food',
                    month: '2026-06',
                },
            }),
            createBudget({
                id: 'budget-2',
                budgetSectionId: 'budget-section-1',
                budgetSection: {
                    id: 'budget-section-1',
                    name: 'Food',
                    month: '2026-06',
                },
                amount: 0.2,
                spent: 0,
                remaining: 0.2,
                progress: 0,
                category: {
                    ...createBudget().category,
                    id: 'category-2',
                    name: 'Dining',
                },
            }),
        ]
        const section = groupBudgetsBySection(budgets)[0]
        render(<BudgetSectionCard section={section} onEdit={vi.fn()} onAddCategory={vi.fn()} />)

        expect(screen.getByRole('heading', { name: 'Food' })).toBeInTheDocument()
        expect(screen.queryByText('Total planned')).not.toBeInTheDocument()
        expect(screen.queryByText('budgeted category')).not.toBeInTheDocument()
        expect(screen.getByRole('list', { name: 'Food budget categories' })).toBeInTheDocument()
        expect(screen.getAllByRole('button', { name: /Groceries|Dining/ })).toHaveLength(2)
        const card = screen.getByRole('region', { name: 'Food' })
        expect(card.querySelector('header span.rounded-full')).not.toBeInTheDocument()
        expect(card.querySelectorAll('.rounded-xl')).toHaveLength(0)
    })

    it('offers add budget for an empty section and renders any remaining budget', async () => {
        const user = userEvent.setup()
        const activeSection = createBudgetSection({
            id: 'section-empty',
            name: 'Empty section',
        })
        const emptyGroup = groupBudgetsBySection([], [activeSection])[0]
        const onAddCategory = vi.fn()
        const { rerender } = render(
            <BudgetSectionCard
                section={emptyGroup}
                onEdit={vi.fn()}
                onAddCategory={onAddCategory}
            />,
        )

        await user.click(
            screen.getByRole('button', { name: 'Add category to Empty section budget' }),
        )
        expect(onAddCategory).toHaveBeenCalledWith(activeSection.id)
        expect(screen.getByText('No budgets in this section yet.')).toBeInTheDocument()

        const existingBudget = createBudget({
            budgetSectionId: 'section-other',
            budgetSection: {
                id: 'section-other',
                name: 'Other section',
                month: '2026-06',
            },
            category: {
                ...createBudget().category,
                section: {
                    id: 'other-category-section',
                    name: 'Other category section',
                    color: 'warning',
                },
            },
        })
        rerender(
            <BudgetSectionCard
                section={groupBudgetsBySection([existingBudget])[0]}
                onEdit={vi.fn()}
                onAddCategory={onAddCategory}
            />,
        )

        expect(screen.getByRole('heading', { name: /Other section/ })).toBeInTheDocument()
        expect(screen.getByRole('button', { name: /Add category to Other section/ })).toBeEnabled()
        expect(screen.getByRole('button', { name: /Groceries/ })).toBeInTheDocument()
    })

    it('opens section editing from the accessible heading button', async () => {
        const user = userEvent.setup()
        const section = groupBudgetsBySection([
            createBudget({ budgetSection: createBudgetSection({ name: 'Essentials' }) }),
        ])[0]
        const onEditSection = vi.fn()

        render(
            <BudgetSectionCard
                section={section}
                onEdit={vi.fn()}
                onAddCategory={vi.fn()}
                onEditSection={onEditSection}
            />,
        )

        const heading = screen.getByRole('heading', { name: /Essentials/ })
        const editButton = screen.getByRole('button', { name: 'Edit Essentials budget section' })
        expect(heading).toContainElement(editButton)
        await user.click(editButton)
        expect(onEditSection).toHaveBeenCalledWith(section.sectionId)
    })
})
