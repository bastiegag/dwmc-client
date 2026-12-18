import userEvent from '@testing-library/user-event'
import type { ComponentProps } from 'react'
import { describe, expect, it, vi } from 'vitest'

import { formatCurrency } from '@/lib/format-currency'
import { createBudget } from '@/test/fixtures/domain'
import { render, screen } from '@/test/utils/render'

import { DashboardBudgetCard } from './DashboardBudgetCard'

const renderCard = (props: Partial<ComponentProps<typeof DashboardBudgetCard>> = {}) =>
    render(
        <DashboardBudgetCard
            budgets={[createBudget()]}
            month="2026-06"
            isLoading={false}
            isError={false}
            isFetching={false}
            onRetry={() => {}}
            {...props}
        />,
        { initialEntries: ['/dashboard'] },
    )

describe('DashboardBudgetCard', () => {
    it('sums the current month in cents and reports overspending without clamping the percentage', () => {
        const budgets = [
            createBudget({
                id: 'budget-a',
                amount: 0.1,
                spent: 0.2,
                remaining: -0.1,
                isOverBudget: true,
                category: { ...createBudget().category, name: 'Groceries' },
            }),
            createBudget({
                id: 'budget-b',
                amount: 0.2,
                spent: 0.2,
                remaining: 0,
                isOverBudget: false,
                category: { ...createBudget().category, id: 'cat-2', name: 'Dining' },
            }),
        ]
        renderCard({ budgets })

        expect(screen.getByText('Total planned').parentElement).toHaveTextContent(
            formatCurrency(0.3).replace(/\u00a0/g, ' '),
        )
        expect(screen.getByText('Total spent').parentElement).toHaveTextContent(
            formatCurrency(0.4).replace(/\u00a0/g, ' '),
        )
        expect(screen.getByText('Total remaining').parentElement).toHaveTextContent(
            formatCurrency(-0.1).replace(/\u00a0/g, ' '),
        )
        const progress = screen.getByRole('progressbar', { name: 'Overall budget usage' })
        expect(progress).toHaveTextContent('133.3%')
        expect(progress).toHaveAttribute('aria-valuenow', '100')
        expect(progress).toHaveAttribute(
            'aria-valuetext',
            '133.3% used. The visual progress is capped at 100%.',
        )
        expect(screen.queryByText('Overall budget usage')).not.toBeInTheDocument()
        expect(screen.getByRole('status')).toHaveTextContent('1 category is over budget')
        expect(screen.getByText('Groceries')).toBeInTheDocument()
    })

    it('shows actual partial usage inside the progress ring', () => {
        renderCard({
            budgets: [
                createBudget({
                    amount: 400,
                    spent: 150,
                    remaining: 250,
                    progress: 37.5,
                    isOverBudget: false,
                }),
            ],
        })

        const progress = screen.getByRole('progressbar', { name: 'Overall budget usage' })
        expect(progress).toHaveTextContent('37.5%')
        expect(progress).toHaveAttribute('aria-valuenow', '37.5')
        expect(progress).toHaveAttribute('aria-valuetext', '37.5% used.')
    })

    it('handles a zero planned amount without inventing a percentage', () => {
        renderCard({
            budgets: [
                createBudget({
                    amount: 0,
                    spent: 25,
                    remaining: -25,
                    isOverBudget: true,
                }),
            ],
        })

        const progress = screen.getByRole('progressbar', { name: 'Overall budget usage' })
        expect(screen.queryByText('Percentage unavailable')).not.toBeInTheDocument()
        expect(progress).not.toHaveTextContent('%')
        expect(progress).toHaveAttribute('aria-valuenow', '100')
        expect(progress).toHaveAttribute(
            'aria-valuetext',
            `Percentage unavailable because total planned spending is zero. ${formatCurrency(25)} spent.`,
        )
    })

    it('describes an empty budget and links to the current month Remaining page', () => {
        renderCard({ budgets: [] })

        expect(screen.getByRole('heading', { name: 'No monthly budget yet' })).toBeInTheDocument()
        expect(screen.getByRole('link', { name: 'View budgets for this month' })).toHaveAttribute(
            'href',
            '/budgets/remaining?month=2026-06',
        )
    })

    it('offers retry after an initial budget failure without showing fabricated totals', async () => {
        const user = userEvent.setup()
        const onRetry = vi.fn()
        renderCard({
            budgets: undefined,
            isError: true,
            errorMessage: 'Budgets unavailable',
            onRetry,
        })

        expect(screen.getByText('Budgets unavailable')).toBeInTheDocument()
        expect(screen.queryByText('Total planned')).not.toBeInTheDocument()
        await user.click(screen.getByRole('button', { name: 'Retry budgets' }))
        expect(onRetry).toHaveBeenCalledOnce()
    })

    it('keeps cached budget data visible after a failed background refresh', async () => {
        const user = userEvent.setup()
        const onRetry = vi.fn()
        renderCard({
            isError: true,
            errorMessage: 'Budget refresh failed',
            onRetry,
        })

        expect(screen.getByText('Budget refresh failed')).toBeInTheDocument()
        expect(screen.getByText('Total planned').parentElement).toHaveTextContent(
            formatCurrency(500).replace(/\u00a0/g, ' '),
        )
        await user.click(screen.getByRole('button', { name: 'Retry budgets' }))
        expect(onRetry).toHaveBeenCalledOnce()
    })
})
