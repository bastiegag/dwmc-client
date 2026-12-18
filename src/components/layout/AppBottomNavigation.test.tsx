import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { AppBottomNavigation } from '@/components/layout'

import { renderMonthAwareNavigation, screen } from '@/test/utils/render'

describe('AppBottomNavigation', () => {
    beforeEach(() => {
        vi.stubEnv('VITE_API_URL', 'http://localhost:8787')
    })

    it('shows Home, Transactions, Budgets, and Accounts', async () => {
        const user = userEvent.setup()

        renderMonthAwareNavigation(<AppBottomNavigation />, '2026-06')

        expect(screen.getAllByRole('link')).toHaveLength(4)
        expect(screen.getByRole('link', { name: 'Home' })).toHaveAttribute('href', '/dashboard')
        expect(screen.getByRole('link', { name: 'Transactions' })).toHaveAttribute(
            'href',
            '/transactions',
        )
        expect(screen.queryByRole('link', { name: 'Tools' })).not.toBeInTheDocument()

        await user.click(screen.getByRole('link', { name: /budgets/i }))

        expect(screen.getByTestId('location-probe')).toHaveTextContent('/budgets?month=2026-06')
    })

    it('activates Transactions for both Overview and History routes', () => {
        renderMonthAwareNavigation(<AppBottomNavigation />, '2026-06', '/transactions/list')

        expect(screen.getByRole('link', { name: 'Transactions' })).toHaveAttribute(
            'aria-current',
            'page',
        )
    })

    it('preserves transaction month and filters without History pagination', () => {
        renderMonthAwareNavigation(
            <AppBottomNavigation />,
            '2026-06',
            '/transactions/list?month=2026-06&search=coffee&page=3',
        )

        expect(screen.getByRole('link', { name: 'Transactions' })).toHaveAttribute(
            'href',
            '/transactions?month=2026-06&search=coffee',
        )
    })
})
