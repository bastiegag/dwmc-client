import { describe, expect, it } from 'vitest'

import { groupBudgetsBySection } from '@/features/budgets/utils/group-budgets-by-section'

import { formatCurrency } from '@/lib/format-currency'
import { createBudget } from '@/test/fixtures/domain'
import { render, screen } from '@/test/utils/render'

import { BudgetRemainingSummary } from './BudgetRemainingSummary'

describe('BudgetRemainingSummary', () => {
    it('uses weighted overall usage instead of averaging category percentages', () => {
        const sections = groupBudgetsBySection([
            createBudget({
                id: 'budget-a',
                amount: 100,
                spent: 100,
                remaining: 0,
                progress: 100,
                isOverBudget: false,
            }),
            createBudget({
                id: 'budget-b',
                amount: 300,
                spent: 0,
                remaining: 300,
                progress: 0,
                isOverBudget: false,
                category: {
                    ...createBudget().category,
                    id: 'category-b',
                    name: 'Utilities',
                },
            }),
        ])
        render(<BudgetRemainingSummary sections={sections} />)

        expect(screen.getByText('25%')).toBeInTheDocument()
        expect(screen.getByRole('progressbar', { name: 'Overall budget usage' })).toHaveAttribute(
            'aria-valuenow',
            '25',
        )
    })

    it('sums planned, spent, and remaining amounts using cents', () => {
        const sections = groupBudgetsBySection([
            createBudget({
                id: 'budget-a',
                amount: 0.1,
                spent: 0.03,
                remaining: 0.07,
                progress: 30,
                isOverBudget: false,
            }),
            createBudget({
                id: 'budget-b',
                amount: 0.2,
                spent: 0.06,
                remaining: 0.14,
                progress: 30,
                isOverBudget: false,
                category: {
                    ...createBudget().category,
                    id: 'category-dining',
                    name: 'Dining',
                },
            }),
        ])
        render(<BudgetRemainingSummary sections={sections} />)

        expect(screen.getByText('Total planned').parentElement).toHaveTextContent(
            formatCurrency(0.3).replace(/\u00a0/g, ' '),
        )
        expect(screen.getByText('Total spent').parentElement).toHaveTextContent(
            formatCurrency(0.09).replace(/\u00a0/g, ' '),
        )
        expect(screen.getByText('Total remaining').parentElement).toHaveTextContent(
            formatCurrency(0.21).replace(/\u00a0/g, ' '),
        )
        expect(screen.getByText('30%')).toBeInTheDocument()
        expect(screen.getByText(/not money available in your accounts/)).toBeInTheDocument()
    })

    it('announces over-budget categories and keeps negative remaining visible', () => {
        const sections = groupBudgetsBySection([
            createBudget({
                amount: 100,
                spent: 125,
                remaining: -25,
                progress: 125,
                isOverBudget: true,
            }),
        ])
        render(<BudgetRemainingSummary sections={sections} />)

        expect(screen.getByRole('status')).toHaveTextContent('1 category is over budget')
        expect(screen.getByText('Total remaining').parentElement).toHaveTextContent(
            formatCurrency(-25).replace(/\u00a0/g, ' '),
        )
        expect(screen.getByRole('progressbar', { name: 'Overall budget usage' })).toHaveAttribute(
            'aria-valuetext',
            '125% used. The visual progress is capped at 100%.',
        )
    })

    it('does not show an invalid usage percentage for a zero planned total', () => {
        const sections = groupBudgetsBySection([
            createBudget({
                amount: 0,
                spent: 25,
                remaining: -25,
                progress: 100,
                isOverBudget: true,
            }),
        ])
        render(<BudgetRemainingSummary sections={sections} />)

        expect(screen.getByText('Percentage unavailable')).toBeInTheDocument()
        expect(screen.getByRole('progressbar', { name: 'Overall budget usage' })).toHaveAttribute(
            'aria-valuetext',
            `Percentage unavailable because total planned spending is zero. ${formatCurrency(25)} spent.`,
        )
    })

    it('shows an empty planned state without division by zero', () => {
        render(<BudgetRemainingSummary sections={[]} />)

        expect(screen.queryByText('0%')).not.toBeInTheDocument()
        expect(screen.getByText('Percentage unavailable')).toBeInTheDocument()
        expect(screen.getByRole('progressbar', { name: 'Overall budget usage' })).toHaveAttribute(
            'aria-valuetext',
            'No planned spending.',
        )
    })
})
