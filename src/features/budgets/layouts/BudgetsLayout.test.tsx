import { Link } from 'react-router-dom'

import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { BudgetRouteHarness } from '@/features/budgets/test-utils/BudgetRouteHarness'
import { renderBudgetRoutes as render } from '@/features/budgets/test-utils/render-budget-routes'

import { formatMonthLabel } from '@/shared/month'
import { createBudget } from '@/test/fixtures/domain'
import { server } from '@/test/mocks/server'
import { MonthLocationProbe } from '@/test/utils/render'

describe('BudgetsLayout', () => {
    beforeEach(() => {
        vi.stubEnv('VITE_API_URL', 'http://localhost:8787')
    })

    it('shares monthly queries and preserves the selected month between child routes', async () => {
        const user = userEvent.setup()
        let budgetRequests = 0
        let sectionRequests = 0
        server.use(
            http.get('http://localhost:8787/budgets*', () => {
                budgetRequests += 1
                return HttpResponse.json({ data: [createBudget()] })
            }),
            http.get('http://localhost:8787/budget-sections*', () => {
                sectionRequests += 1
                return HttpResponse.json({ data: [] })
            }),
        )

        render(
            <>
                <Link to="/budgets?month=2026-06">Open Plan</Link>
                <Link to="/budgets/remaining?month=2026-06">Open Remaining</Link>
                <MonthLocationProbe />
                <BudgetRouteHarness />
            </>,
            { initialEntries: ['/budgets?month=2026-06'] },
        )

        expect(screen.getByRole('heading', { name: 'Budgets' })).toHaveClass('sr-only')
        expect(screen.queryByRole('navigation', { name: 'Budget views' })).not.toBeInTheDocument()
        await screen.findAllByText('Total planned')

        await user.click(screen.getByRole('link', { name: 'Open Remaining' }))
        expect(screen.getByTestId('location-probe')).toHaveTextContent(
            '/budgets/remaining?month=2026-06',
        )

        await user.click(screen.getByRole('link', { name: 'Open Plan' }))
        expect(screen.getByTestId('location-probe')).toHaveTextContent('/budgets?month=2026-06')
        expect(screen.queryByRole('navigation', { name: 'Budget views' })).not.toBeInTheDocument()
        await waitFor(() => {
            expect(budgetRequests).toBe(1)
            expect(sectionRequests).toBe(1)
        })
    })

    it('owns month navigation without adding a subtitle and updates the selected month', async () => {
        const user = userEvent.setup()
        render(
            <>
                <MonthLocationProbe />
                <BudgetRouteHarness />
            </>,
            { initialEntries: ['/budgets?month=2026-06'] },
        )

        const previousButton = screen.getByRole('button', { name: 'Go to previous month' })
        const monthNavigator = previousButton.parentElement
        expect(monthNavigator).not.toBeNull()
        expect(within(monthNavigator!).getAllByRole('status')).toHaveLength(1)
        expect(within(monthNavigator!).getByRole('status')).toHaveTextContent(
            formatMonthLabel('2026-06'),
        )

        await user.click(previousButton)
        expect(screen.getByTestId('location-probe')).toHaveTextContent('/budgets?month=2026-05')

        await user.click(screen.getByRole('button', { name: 'Go to next month' }))
        expect(screen.getByTestId('location-probe')).toHaveTextContent('/budgets?month=2026-06')
    })

    it('retries the shared budget query after an initial error', async () => {
        const user = userEvent.setup()
        let requestCount = 0
        server.use(
            http.get('http://localhost:8787/budgets*', () => {
                requestCount += 1
                if (requestCount === 1) {
                    return HttpResponse.json(
                        { error: { message: 'Budgets unavailable' } },
                        { status: 500 },
                    )
                }
                return HttpResponse.json({ data: [] })
            }),
        )

        render(<BudgetRouteHarness />)

        expect(await screen.findByText('Budgets unavailable')).toBeInTheDocument()
        expect(screen.getByRole('alert')).toHaveTextContent('Could not load budgets')
        await user.click(screen.getByRole('button', { name: 'Retry' }))
        expect(await screen.findByText('Total planned')).toBeInTheDocument()
        expect(screen.queryByRole('alert')).not.toBeInTheDocument()
        expect(requestCount).toBe(2)
    })
})
