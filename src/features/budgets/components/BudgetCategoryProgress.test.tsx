import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { axe } from 'vitest-axe'

import { formatCurrency } from '@/lib/format-currency'
import { createBudget } from '@/test/fixtures/domain'
import { render, screen } from '@/test/utils/render'

import { BudgetCategoryProgress } from './BudgetCategoryProgress'

const renderProgress = (budget: ReturnType<typeof createBudget>, onSelect = vi.fn()) => {
    render(
        <ul>
            <BudgetCategoryProgress budget={budget} onSelect={onSelect} />
        </ul>,
    )
    return onSelect
}

describe('BudgetCategoryProgress', () => {
    it('derives spending progress from amounts and opens category details from the whole indicator', async () => {
        const user = userEvent.setup()
        const budget = createBudget({
            amount: 100,
            spent: 25,
            remaining: 75,
            progress: 0,
            isOverBudget: false,
        })
        const onSelect = renderProgress(budget)
        const progress = screen.getByRole('progressbar', { name: 'Groceries budget usage' })

        expect(progress).toHaveAttribute('aria-valuenow', '25')
        expect(progress).toHaveAttribute('aria-valuetext', '25% used')
        expect(screen.getByRole('button', { name: /Groceries/ })).toHaveTextContent(
            formatCurrency(75).replace(/\u00a0/g, ' '),
        )
        await user.click(screen.getByRole('button', { name: /Groceries/ }))

        expect(onSelect).toHaveBeenCalledWith(budget)
    })

    it.each([
        {
            name: 'no spending',
            budget: createBudget({
                amount: 100,
                spent: 0,
                remaining: 100,
                progress: 0,
                isOverBudget: false,
            }),
            value: '0',
            description: '0% used',
        },
        {
            name: 'partial spending',
            budget: createBudget({
                amount: 100,
                spent: 50,
                remaining: 50,
                progress: 50,
                isOverBudget: false,
            }),
            value: '50',
            description: '50% used',
        },
        {
            name: 'fully consumed budget',
            budget: createBudget({
                amount: 100,
                spent: 100,
                remaining: 0,
                progress: 100,
                isOverBudget: false,
            }),
            value: '100',
            description: '100% used. Budget fully used.',
        },
    ])('renders $name', ({ budget, value, description }) => {
        renderProgress(budget)
        const progress = screen.getByRole('progressbar', { name: 'Groceries budget usage' })

        expect(progress).toHaveAttribute('aria-valuenow', value)
        expect(progress).toHaveAttribute('aria-valuetext', description)
    })

    it('caps an over-budget ring but retains the actual percentage and negative remaining amount', () => {
        const budget = createBudget({
            amount: 100,
            spent: 125,
            remaining: -25,
            progress: 125,
            isOverBudget: true,
        })
        renderProgress(budget)
        const progress = screen.getByRole('progressbar', { name: 'Groceries budget usage' })

        expect(progress).toHaveAttribute('aria-valuenow', '100')
        expect(progress).toHaveAttribute(
            'aria-valuetext',
            `125% used. Over budget by ${formatCurrency(25)}. The visual ring is capped at 100%.`,
        )
        expect(screen.getByRole('button', { name: /Groceries/ })).toHaveTextContent(
            formatCurrency(-25).replace(/\u00a0/g, ' '),
        )
        expect(screen.getByText('Over budget')).toBeInTheDocument()
    })

    it('renders a complete ring while preserving over-budget usage above 100%', () => {
        renderProgress(
            createBudget({
                amount: 400,
                spent: 450,
                remaining: -50,
                progress: 112.5,
                isOverBudget: true,
            }),
        )

        const progress = screen.getByRole('progressbar', { name: 'Groceries budget usage' })
        const indicator = progress.querySelector('circle:nth-of-type(2)')
        expect(indicator).not.toHaveAttribute('stroke-dasharray')
        expect(indicator).not.toHaveAttribute('stroke-dashoffset')
        expect(progress).toHaveAttribute('aria-valuenow', '100')
        expect(progress).toHaveAttribute(
            'aria-valuetext',
            `112.5% used. Over budget by ${formatCurrency(50)}. The visual ring is capped at 100%.`,
        )
        expect(screen.getByRole('button', { name: /Groceries/ })).toHaveTextContent(
            formatCurrency(-50).replace(/\u00a0/g, ' '),
        )
    })

    it.each([
        {
            name: 'zero planned without spending',
            spent: 0,
            remaining: 0,
            isOverBudget: false,
            value: '0',
            description: 'No planned spending; percentage unavailable.',
        },
        {
            name: 'zero planned with spending',
            spent: 20,
            remaining: -20,
            isOverBudget: true,
            value: '100',
            description: `Over budget by ${formatCurrency(20)}. Percentage unavailable because the planned budget is zero.`,
        },
    ])(
        'handles $name without inventing a percentage',
        ({ spent, remaining, isOverBudget, value, description }) => {
            renderProgress(
                createBudget({
                    amount: 0,
                    spent,
                    remaining,
                    progress: 100,
                    isOverBudget,
                }),
            )
            const progress = screen.getByRole('progressbar', { name: 'Groceries budget usage' })

            expect(progress).toHaveAttribute('aria-valuenow', value)
            expect(progress).toHaveAttribute('aria-valuetext', description)
        },
    )

    it('remains accessible for long names and large amounts', async () => {
        renderProgress(
            createBudget({
                amount: 9_999_999_999.99,
                spent: 0,
                remaining: 9_999_999_999.99,
                progress: 0,
                isOverBudget: false,
                category: {
                    ...createBudget().category,
                    name: 'Household essentials and recurring home maintenance expenses',
                },
            }),
        )

        expect(
            screen.getByRole('button', {
                name: /Household essentials and recurring home maintenance expenses/,
            }),
        ).toBeInTheDocument()
        expect((await axe(document.body)).violations).toHaveLength(0)
    })
})
