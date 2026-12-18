import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'

import { groupBudgetsBySection } from '@/features/budgets/utils/group-budgets-by-section'

import { formatCurrency } from '@/lib/format-currency'
import { createBudget, createBudgetSection } from '@/test/fixtures/domain'
import { render, screen, within } from '@/test/utils/render'

import { BudgetRemainingSectionCard } from './BudgetRemainingSectionCard'

describe('BudgetRemainingSectionCard', () => {
    it('shows separate remaining amount and label, over-budget counts, and selects category indicators', async () => {
        const user = userEvent.setup()
        const budgets = [
            createBudget({
                id: 'budget-groceries',
                amount: 100,
                spent: 125,
                remaining: -25,
                progress: 125,
                isOverBudget: true,
            }),
            createBudget({
                id: 'budget-dining',
                amount: 80,
                spent: 20,
                remaining: 60,
                progress: 25,
                isOverBudget: false,
                category: {
                    ...createBudget().category,
                    id: 'category-dining',
                    name: 'Dining',
                },
            }),
        ]
        const section = groupBudgetsBySection(budgets)[0]
        const onSelectBudget = vi.fn()
        render(<BudgetRemainingSectionCard section={section} onSelectBudget={onSelectBudget} />)

        const card = screen.getByRole('region', { name: 'Household' })
        expect(card.querySelector('header span.rounded-full')).not.toBeInTheDocument()
        const remainingAmount = card.querySelector('header > p > span')
        expect(remainingAmount).toHaveTextContent(formatCurrency(35).replace(/\u00a0/g, ' '))
        expect(remainingAmount).toHaveClass('text-base', 'font-semibold', 'tabular-nums')
        expect(within(card).getByText('remaining')).toHaveClass(
            'text-xs',
            'font-normal',
            'text-muted-foreground',
        )
        expect(within(card).getByText('1 category over budget')).toBeInTheDocument()

        await user.click(within(card).getByRole('button', { name: /Groceries/ }))
        expect(onSelectBudget).toHaveBeenCalledWith(budgets[0])
    })

    it('wraps long section names and large remaining amounts without changing their values', () => {
        const section = groupBudgetsBySection([
            createBudget({
                amount: 9876543.21,
                spent: 123.21,
                remaining: 9876420,
                budgetSection: {
                    id: 'section-long',
                    name: 'Household essentials and recurring home maintenance expenses',
                    month: '2026-06',
                },
            }),
        ])[0]

        render(<BudgetRemainingSectionCard section={section} onSelectBudget={vi.fn()} />)

        const remainingAmount = screen.getByRole('region').querySelector('header > p > span')
        expect(remainingAmount).toHaveTextContent(
            formatCurrency(section.totalRemaining).replace(/\u00a0/g, ' '),
        )
        expect(screen.getByText('remaining')).toBeInTheDocument()
        expect(
            screen.getByRole('heading', {
                name: 'Household essentials and recurring home maintenance expenses',
            }),
        ).toBeInTheDocument()
    })

    it('renders empty sections without budget management actions', () => {
        const emptySection = groupBudgetsBySection(
            [],
            [createBudgetSection({ id: 'section-empty', name: 'Household' })],
        )[0]
        render(<BudgetRemainingSectionCard section={emptySection} onSelectBudget={vi.fn()} />)

        expect(screen.getByText('No budgets in this section yet.')).toBeInTheDocument()
        expect(screen.queryByRole('button', { name: /Add category/ })).not.toBeInTheDocument()
    })
})
