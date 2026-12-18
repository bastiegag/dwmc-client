import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { BudgetRouteHarness } from '@/features/budgets/test-utils/BudgetRouteHarness'
import { renderBudgetRoutes as render } from '@/features/budgets/test-utils/render-budget-routes'

import { formatCurrency } from '@/lib/format-currency'
import { createBudget, createBudgetSection } from '@/test/fixtures/domain'
import { server } from '@/test/mocks/server'

describe('BudgetRemainingPage', () => {
    beforeEach(() => {
        vi.stubEnv('VITE_API_URL', 'http://localhost:8787')
    })

    it('shows precise totals and read-only budget details', async () => {
        const user = userEvent.setup()
        const budgets = [
            createBudget({
                id: 'budget-1',
                amount: 0.1,
                spent: 0.1,
                remaining: 0.1,
                progress: 100,
                isOverBudget: false,
            }),
            createBudget({
                id: 'budget-2',
                amount: 0.2,
                spent: 0.2,
                remaining: 0.2,
                progress: 100,
                isOverBudget: false,
                category: {
                    ...createBudget().category,
                    id: 'cat-2',
                    name: 'Utilities',
                },
            }),
        ]
        server.use(
            http.get('http://localhost:8787/budgets*', () => HttpResponse.json({ data: budgets })),
            http.get('http://localhost:8787/budget-sections*', () =>
                HttpResponse.json({ data: [createBudgetSection()] }),
            ),
        )

        render(<BudgetRouteHarness />, {
            initialEntries: ['/budgets/remaining?month=2026-06'],
        })

        const expectedTotal = formatCurrency(0.3).replace(/\u00a0/g, ' ')
        const totalSpentLabel = await screen.findByText('Total spent')
        expect(totalSpentLabel.parentElement).toHaveTextContent(expectedTotal)

        expect(screen.queryByRole('button', { name: 'Add section' })).not.toBeInTheDocument()
        expect(
            screen.queryByRole('button', { name: /Add category to .* budget/ }),
        ).not.toBeInTheDocument()
        await user.click(screen.getByRole('button', { name: /Groceries/ }))

        const detailsDialog = await screen.findByRole('dialog', {
            name: 'Groceries budget details',
        })
        expect(detailsDialog).toHaveTextContent('Household · 2026-06')
        expect(detailsDialog).toHaveTextContent('Transactions')
        expect(
            within(detailsDialog).queryByRole('button', { name: 'Edit budget' }),
        ).not.toBeInTheDocument()
        expect(
            within(detailsDialog).queryByRole('button', { name: 'View transactions' }),
        ).not.toBeInTheDocument()

        await user.keyboard('{Escape}')
        await waitFor(() => {
            expect(
                screen.queryByRole('dialog', { name: 'Groceries budget details' }),
            ).not.toBeInTheDocument()
        })
    })
})
