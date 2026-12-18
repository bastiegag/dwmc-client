import '@testing-library/jest-dom/vitest'

import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { render } from '@/test/utils/render'

import { AppLayout } from './AppLayout'

const mockLogout = vi.fn()
let mockIsLoggingOut = false

const renderAppLayout = (initialEntry = '/') => {
    return render(<AppLayout />, { initialEntries: [initialEntry] })
}

const expectNavigationBeforeMain = (navigation: HTMLElement) => {
    const main = screen.getByRole('main')

    expect(main.contains(navigation)).toBe(false)
    expect(navigation.compareDocumentPosition(main) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
}

vi.mock('@/features/auth/hooks', () => ({
    useLogout: () => ({ logout: mockLogout, isPending: mockIsLoggingOut }),
}))

vi.mock('sonner', () => ({
    toast: Object.assign(vi.fn(), { success: vi.fn(), error: vi.fn() }),
}))

vi.mock('@/components/layout/ThemeToggle', () => ({
    ThemeToggle: () => null,
}))

describe('AppLayout', () => {
    beforeEach(() => {
        mockLogout.mockReset()
        mockIsLoggingOut = false
    })

    it('keeps Dashboard independent of transaction navigation and stale month queries', () => {
        renderAppLayout('/dashboard?month=2026-06')
        expect(screen.queryByRole('button', { name: /previous month/i })).not.toBeInTheDocument()
        expect(screen.queryByRole('button', { name: /next month/i })).not.toBeInTheDocument()
        expect(
            screen.queryByRole('navigation', { name: 'Dashboard sections' }),
        ).not.toBeInTheDocument()
        expect(screen.getByRole('link', { name: "Dude, where's my cash? — Home" })).toHaveAttribute(
            'href',
            '/dashboard',
        )
        expect(screen.getByRole('link', { name: 'DWMC — Home' })).toHaveAttribute(
            'href',
            '/dashboard',
        )
        expect(screen.getByRole('button', { name: 'Open menu' })).toBeInTheDocument()
    })

    it('leaves the Budget month navigator to the nested Budgets layout', () => {
        renderAppLayout('/budgets?month=2026-06')
        const navigation = screen.getByRole('navigation', { name: 'Budget views' })
        expect(screen.queryByRole('button', { name: /previous month/i })).not.toBeInTheDocument()
        expect(screen.queryByRole('button', { name: /next month/i })).not.toBeInTheDocument()
        expectNavigationBeforeMain(navigation)
    })

    it('leaves the transaction month navigator to the nested Transactions layout', () => {
        renderAppLayout('/transactions/list?month=2026-06')
        expect(screen.getByRole('navigation', { name: 'Transactions views' })).toBeInTheDocument()
        expect(screen.queryByRole('button', { name: /previous month/i })).not.toBeInTheDocument()
        expect(screen.queryByRole('button', { name: /next month/i })).not.toBeInTheDocument()
    })

    it.each([
        {
            entry: '/transactions?month=2026-06&search=coffee&type=EXPENSE&page=4&source=dashboard',
            activeView: 'Overview',
            expectedMonth: '2026-06',
        },
        {
            entry: '/transactions/list?period=weekly&week=2026-11-23&search=coffee&type=EXPENSE&page=4&source=dashboard',
            activeView: 'History',
            expectedMonth: '2026-11',
        },
    ])(
        'renders one Transactions navigation on $activeView and preserves canonical URL state',
        ({ entry, activeView, expectedMonth }) => {
            renderAppLayout(entry)

            const navigation = screen.getByRole('navigation', { name: 'Transactions views' })
            const overviewLink = screen.getByRole('link', { name: 'Overview' })
            const historyLink = screen.getByRole('link', { name: 'History' })

            expect(screen.getAllByRole('navigation', { name: 'Transactions views' })).toHaveLength(
                1,
            )
            const activeLink = activeView === 'Overview' ? overviewLink : historyLink
            const inactiveLink = activeView === 'Overview' ? historyLink : overviewLink
            expect(activeLink).toHaveAttribute('aria-current', 'page')
            expect(inactiveLink).not.toHaveAttribute('aria-current')
            expectNavigationBeforeMain(navigation)

            for (const link of [overviewLink, historyLink]) {
                const searchParams = new URLSearchParams(
                    new URL(link.getAttribute('href') ?? '', 'http://localhost').search,
                )
                expect(searchParams.get('month')).toBe(expectedMonth)
                expect(searchParams.get('search')).toBe('coffee')
                expect(searchParams.get('type')).toBe('EXPENSE')
                expect(searchParams.get('source')).toBe('dashboard')
                expect(searchParams.has('page')).toBe(false)
                expect(searchParams.has('period')).toBe(false)
                expect(searchParams.has('week')).toBe(false)
            }
        },
    )

    it.each([
        { entry: '/budgets?month=2026-06&source=dashboard', activeView: 'Plan' },
        { entry: '/budgets/remaining?month=2026-06&source=dashboard', activeView: 'Remaining' },
    ])(
        'renders one Budget navigation on $activeView and preserves the selected month',
        ({ entry, activeView }) => {
            renderAppLayout(entry)

            const navigation = screen.getByRole('navigation', { name: 'Budget views' })
            const planLink = screen.getByRole('link', { name: 'Plan' })
            const remainingLink = screen.getByRole('link', { name: 'Remaining' })
            expect(screen.getAllByRole('navigation', { name: 'Budget views' })).toHaveLength(1)
            const activeLink = activeView === 'Plan' ? planLink : remainingLink
            const inactiveLink = activeView === 'Plan' ? remainingLink : planLink
            expect(activeLink).toHaveAttribute('aria-current', 'page')
            expect(inactiveLink).not.toHaveAttribute('aria-current')
            expectNavigationBeforeMain(navigation)

            for (const link of [planLink, remainingLink]) {
                const searchParams = new URLSearchParams(
                    new URL(link.getAttribute('href') ?? '', 'http://localhost').search,
                )
                expect(searchParams.get('month')).toBe('2026-06')
                expect(searchParams.get('source')).toBe('dashboard')
            }
        },
    )

    it.each(['/dashboard', '/accounts', '/categories'])(
        'does not render section navigation on unrelated route %s',
        (entry) => {
            renderAppLayout(entry)
            expect(screen.queryByRole('navigation', { name: 'Transactions views' })).toBeNull()
            expect(screen.queryByRole('navigation', { name: 'Budget views' })).toBeNull()
        },
    )

    it('hides the month navigator on routes that do not need it', () => {
        renderAppLayout('/accounts')
        expect(screen.queryByRole('status')).not.toBeInTheDocument()
    })

    it('provides a focusable target for the skip link', () => {
        renderAppLayout('/accounts')

        expect(screen.getByRole('link', { name: 'Skip to main content' })).toHaveAttribute(
            'href',
            '#main-content',
        )
        expect(screen.getByRole('main')).toHaveAttribute('tabindex', '-1')
    })

    it('calls the existing logout action from the menu', async () => {
        mockLogout.mockResolvedValueOnce(undefined)
        const user = userEvent.setup()
        renderAppLayout()
        await user.click(screen.getByRole('button', { name: 'Open menu' }))
        await user.click(screen.getByRole('button', { name: 'Logout' }))
        expect(mockLogout).toHaveBeenCalledOnce()
    })

    it('disables Logout while the existing mutation is pending', async () => {
        mockIsLoggingOut = true
        const user = userEvent.setup()
        renderAppLayout()
        await user.click(screen.getByRole('button', { name: 'Open menu' }))
        expect(screen.getByRole('button', { name: 'Logging out...' })).toBeDisabled()
    })
})
