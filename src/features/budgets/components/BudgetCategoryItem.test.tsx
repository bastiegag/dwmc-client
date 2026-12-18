import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { axe } from 'vitest-axe'

import { formatCurrency } from '@/lib/format-currency'
import { createBudget } from '@/test/fixtures/domain'
import { render, screen } from '@/test/utils/render'

import { BudgetCategoryItem } from './BudgetCategoryItem'

const renderItem = (budget: ReturnType<typeof createBudget>, onEdit: () => void) =>
    render(
        <main>
            <ul>
                <BudgetCategoryItem budget={budget} onEdit={onEdit} />
            </ul>
        </main>,
    )

describe('BudgetCategoryItem', () => {
    it('shows the amount without a planned label and opens editing from the entire row', async () => {
        const user = userEvent.setup()
        const budget = createBudget()
        const onEdit = vi.fn()
        renderItem(budget, onEdit)

        const row = screen.getByRole('button', { name: /Groceries/ })
        expect(row).toHaveTextContent(formatCurrency(budget.amount).replace(/\u00a0/g, ' '))
        expect(row).not.toHaveTextContent('Planned')
        expect(row.querySelector('.size-9')).toHaveClass('rounded-full')
        await user.click(row)

        expect(onEdit).toHaveBeenCalledWith(budget)
    })

    it('keeps long category names wrap-safe and accessible', async () => {
        const budget = createBudget({
            category: {
                ...createBudget().category,
                name: 'A very long category name that should wrap without overflowing',
            },
        })
        renderItem(budget, vi.fn())

        expect(
            screen.getByRole('button', {
                name: /A very long category name that should wrap without overflowing/,
            }),
        ).toBeInTheDocument()
        expect((await axe(document.body)).violations).toHaveLength(0)
    })
})
