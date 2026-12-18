import { describe, expect, it } from 'vitest'

import { TransactionExpenseBreakdown } from '@/features/transactions/components/TransactionExpenseBreakdown'
import type { TransactionOverviewExpenseBreakdown } from '@/features/transactions/types/transaction.types'

import { render, screen, within } from '@/test/utils/render'

const createItem = (
    overrides: Partial<TransactionOverviewExpenseBreakdown> = {},
): TransactionOverviewExpenseBreakdown => ({
    categoryId: 'cat-1',
    name: 'Groceries',
    icon: 'shopping-cart',
    section: { id: 'section-1', name: 'Living', color: 'success' },
    total: 75,
    transactionCount: 2,
    percentage: 75,
    ...overrides,
})

describe('TransactionExpenseBreakdown', () => {
    it('preserves backend order and displays backend percentages accessibly', () => {
        render(
            <TransactionExpenseBreakdown
                items={[
                    createItem(),
                    createItem({
                        categoryId: 'cat-2',
                        name: 'Dining',
                        total: 25,
                        percentage: 25,
                    }),
                ]}
            />,
        )

        const list = screen.getByRole('list')
        const items = within(list).getAllByRole('listitem')
        expect(items[0]).toHaveTextContent('Groceries')
        expect(items[1]).toHaveTextContent('Dining')
        expect(
            screen.getByRole('progressbar', { name: 'Groceries share of matching expenses' }),
        ).toHaveAttribute('aria-valuetext', '75% of matching expenses')
        expect(screen.getByText('25% of expenses')).toBeInTheDocument()
    })

    it('uses neutral fallbacks for unavailable category and section metadata', () => {
        render(
            <TransactionExpenseBreakdown
                items={[
                    createItem({
                        categoryId: null,
                        name: null,
                        icon: null,
                        section: null,
                        percentage: 100,
                    }),
                ]}
            />,
        )

        expect(screen.getByText('Category unavailable')).toBeInTheDocument()
        expect(
            screen.getByRole('progressbar', {
                name: 'Category unavailable share of matching expenses',
            }),
        ).toHaveAttribute('aria-valuetext', '100% of matching expenses')
        expect(screen.queryByText('Uncategorized')).not.toBeInTheDocument()
    })

    it('shows a section-level empty state when no expenses match', () => {
        render(<TransactionExpenseBreakdown items={[]} />)

        expect(screen.getByRole('status')).toHaveTextContent(
            'No expenses match this month and its filters.',
        )
    })
})
