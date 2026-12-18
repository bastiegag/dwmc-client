import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { fireEvent, MonthLocationProbe, render, screen, waitFor } from '@/test/utils/render'

import { AppMenuDrawer } from './AppMenuDrawer'

describe('AppMenuDrawer', () => {
    beforeEach(() => {
        vi.stubEnv('VITE_API_URL', 'http://localhost:8787')
    })

    it('opens as an accessible dialog and restores focus after Escape', async () => {
        const user = userEvent.setup()
        render(<AppMenuDrawer onLogout={vi.fn()} />)

        const trigger = screen.getByRole('button', { name: 'Open menu' })
        expect(trigger).toHaveAttribute('aria-expanded', 'false')
        await user.click(trigger)

        const dialog = await screen.findByRole('dialog', { name: 'Menu' })
        expect(trigger).toHaveAttribute('aria-expanded', 'true')
        expect(trigger).toHaveAttribute('aria-controls', dialog.id)
        expect(dialog.contains(document.activeElement)).toBe(true)

        await user.keyboard('{Escape}')

        await waitFor(() => expect(dialog).not.toBeInTheDocument())
        expect(trigger).toHaveAttribute('aria-expanded', 'false')
        expect(trigger).toHaveFocus()
    })

    it('closes after navigation and does not carry the current URL query', async () => {
        const user = userEvent.setup()
        render(
            <>
                <AppMenuDrawer onLogout={vi.fn()} />
                <MonthLocationProbe />
            </>,
            { initialEntries: ['/transactions?month=2026-06&search=coffee'] },
        )

        const trigger = screen.getByRole('button', { name: 'Open menu' })
        await user.click(trigger)

        expect(screen.getByRole('link', { name: 'Categories' })).toHaveAttribute(
            'href',
            '/categories',
        )
        expect(screen.getByRole('link', { name: 'Profile' })).toHaveAttribute(
            'href',
            '/tools/profile',
        )
        expect(screen.getByRole('link', { name: 'Settings' })).toHaveAttribute(
            'href',
            '/tools/settings',
        )

        await user.click(screen.getByRole('link', { name: 'Settings' }))

        expect(screen.getByTestId('location-probe')).toHaveTextContent('/tools/settings')
        await waitFor(() =>
            expect(screen.queryByRole('dialog', { name: 'Menu' })).not.toBeInTheDocument(),
        )
        expect(trigger).toHaveFocus()
    })

    it('blocks duplicate logout requests while pending and leaves the menu open after failure', async () => {
        const user = userEvent.setup()
        let rejectLogout: ((reason: Error) => void) | undefined
        const onLogout = vi.fn(
            () =>
                new Promise<void>((_resolve, reject) => {
                    rejectLogout = reject
                }),
        )
        render(<AppMenuDrawer onLogout={onLogout} />)

        await user.click(screen.getByRole('button', { name: 'Open menu' }))
        const logoutButton = screen.getByRole('button', { name: 'Logout' })
        await user.click(logoutButton)

        const pendingButton = screen.getByRole('button', { name: 'Logging out...' })
        expect(pendingButton).toBeDisabled()
        fireEvent.click(pendingButton)

        expect(onLogout).toHaveBeenCalledOnce()
        rejectLogout?.(new Error('Logout failed'))
        await waitFor(() => expect(screen.getByRole('button', { name: 'Logout' })).toBeEnabled())
        expect(screen.getByRole('dialog', { name: 'Menu' })).toBeInTheDocument()
    })

    it('disables the logout action while the existing logout mutation is pending', async () => {
        const user = userEvent.setup()
        render(<AppMenuDrawer onLogout={vi.fn()} isLoggingOut />)

        await user.click(screen.getByRole('button', { name: 'Open menu' }))

        expect(screen.getByRole('button', { name: 'Logging out...' })).toBeDisabled()
    })
})
