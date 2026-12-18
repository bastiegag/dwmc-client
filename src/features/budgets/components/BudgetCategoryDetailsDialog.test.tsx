import { useState } from 'react'

import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'

import { formatCurrency } from '@/lib/format-currency'
import { createBudget } from '@/test/fixtures/domain'
import { render, screen, waitFor } from '@/test/utils/render'

import { BudgetCategoryDetailsDialog } from './BudgetCategoryDetailsDialog'

describe('BudgetCategoryDetailsDialog', () => {
    it('shows read-only budget information with no editing or navigation actions', () => {
        const budget = createBudget({
            amount: 100,
            spent: 25,
            remaining: 75,
            progress: 25,
            isOverBudget: false,
        })
        render(<BudgetCategoryDetailsDialog budget={budget} onOpenChange={vi.fn()} />)

        const dialog = screen.getByRole('dialog', { name: 'Groceries budget details' })
        expect(dialog).toHaveTextContent('Household · 2026-06')
        expect(screen.getByText('Planned').parentElement).toHaveTextContent(
            formatCurrency(100).replace(/\u00a0/g, ' '),
        )
        expect(screen.getByText('Spent').parentElement).toHaveTextContent(
            formatCurrency(25).replace(/\u00a0/g, ' '),
        )
        expect(screen.getByText('Remaining').parentElement).toHaveTextContent(
            formatCurrency(75).replace(/\u00a0/g, ' '),
        )
        expect(screen.getByText('Budget usage').parentElement).toHaveTextContent('25% used')
        expect(screen.getByText('Transactions').parentElement).toHaveTextContent('4 transactions')
        expect(screen.queryByRole('button', { name: 'Edit budget' })).not.toBeInTheDocument()
        expect(screen.queryByRole('button', { name: 'View transactions' })).not.toBeInTheDocument()
        expect(screen.getAllByRole('button')).toHaveLength(1)
        expect(screen.getByRole('button', { name: 'Close budget details' })).toBeInTheDocument()
    })

    it('shows fully spent status without an over-budget warning', () => {
        render(
            <BudgetCategoryDetailsDialog
                budget={createBudget({
                    amount: 100,
                    spent: 100,
                    remaining: 0,
                    progress: 100,
                    isOverBudget: false,
                })}
                onOpenChange={vi.fn()}
            />,
        )

        expect(screen.getByText('Budget usage').parentElement).toHaveTextContent('100% used')
        expect(screen.queryByRole('status')).not.toBeInTheDocument()
    })

    it('shows the over-budget warning and signed remaining amount', () => {
        render(
            <BudgetCategoryDetailsDialog
                budget={createBudget({
                    amount: 100,
                    spent: 125,
                    remaining: -25,
                    progress: 125,
                    isOverBudget: true,
                })}
                onOpenChange={vi.fn()}
            />,
        )

        expect(screen.getByText('Remaining').parentElement).toHaveTextContent(
            formatCurrency(-25).replace(/\u00a0/g, ' '),
        )
        expect(screen.getByRole('status')).toHaveTextContent(
            `Over budget by ${formatCurrency(25).replace(/\u00a0/g, ' ')}`,
        )
    })

    it('does not present a usage percentage for a zero budget', () => {
        render(
            <BudgetCategoryDetailsDialog
                budget={createBudget({
                    amount: 0,
                    spent: 0,
                    remaining: 0,
                    progress: 0,
                    isOverBudget: false,
                })}
                onOpenChange={vi.fn()}
            />,
        )

        expect(screen.getByText('Budget usage').parentElement).toHaveTextContent(
            'Percentage unavailable because no positive budget limit is set.',
        )
    })

    it('closes with Escape and the close icon, restoring focus to the opener', async () => {
        const user = userEvent.setup()
        const budget = createBudget()
        const ControlledDialog = () => {
            const [isOpen, setOpen] = useState(false)

            return (
                <>
                    <button type="button" onClick={() => setOpen(true)}>
                        Open budget details
                    </button>
                    {isOpen ? (
                        <BudgetCategoryDetailsDialog
                            budget={budget}
                            onOpenChange={(open) => {
                                if (!open) setOpen(false)
                            }}
                        />
                    ) : null}
                </>
            )
        }

        render(<ControlledDialog />)
        const opener = screen.getByRole('button', { name: 'Open budget details' })
        await user.click(opener)
        expect(screen.getByRole('dialog', { name: 'Groceries budget details' })).toBeInTheDocument()

        await user.keyboard('{Escape}')
        await waitFor(() =>
            expect(screen.queryByRole('dialog', { name: 'Groceries budget details' })).toBeNull(),
        )
        expect(opener).toHaveFocus()

        await user.click(opener)
        await user.click(screen.getByRole('button', { name: 'Close budget details' }))
        await waitFor(() =>
            expect(screen.queryByRole('dialog', { name: 'Groceries budget details' })).toBeNull(),
        )
        expect(opener).toHaveFocus()
    })
})
