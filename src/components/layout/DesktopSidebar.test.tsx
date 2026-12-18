import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { DesktopSidebar } from '@/components/layout/DesktopSidebar'

import {
    MonthLocationProbe,
    render,
    renderMonthAwareNavigation,
    screen,
    within,
} from '@/test/utils/render'

describe('DesktopSidebar', () => {
    beforeEach(() => {
        vi.stubEnv('VITE_API_URL', 'http://localhost:8787')
    })

    it('shows the four primary sections and preserves the month for Budgets', async () => {
        const user = userEvent.setup()

        renderMonthAwareNavigation(<DesktopSidebar />, '2026-07')

        expect(screen.getByRole('link', { name: 'DWMC — Home' })).toHaveAttribute(
            'href',
            '/dashboard',
        )
        const navigation = screen.getByRole('navigation', { name: 'Main navigation' })
        expect(
            within(navigation)
                .getAllByRole('link')
                .map((link) => link.textContent),
        ).toEqual(['Dashboard', 'Transactions', 'Budgets', 'Accounts'])
        expect(within(navigation).queryByRole('link', { name: 'Tools' })).not.toBeInTheDocument()
        expect(within(navigation).getByRole('link', { name: 'Dashboard' })).toHaveAttribute(
            'href',
            '/dashboard',
        )
        expect(screen.getByRole('link', { name: 'Accounts' })).toHaveAttribute('href', '/accounts')

        await user.click(screen.getByRole('link', { name: 'Budgets' }))

        expect(screen.getByTestId('location-probe')).toHaveTextContent('/budgets?month=2026-07')
    })

    it('preserves transaction month and filters without carrying History pagination', async () => {
        const user = userEvent.setup()
        render(
            <>
                <DesktopSidebar />
                <MonthLocationProbe />
            </>,
            {
                initialEntries: ['/transactions/list?month=2026-06&search=coffee&page=3'],
            },
        )

        const transactionsLink = screen.getByRole('link', { name: 'Transactions' })
        expect(transactionsLink).toHaveAttribute('aria-current', 'page')

        await user.click(transactionsLink)

        expect(screen.getByTestId('location-probe')).toHaveTextContent(
            '/transactions?month=2026-06&search=coffee',
        )
    })
})
