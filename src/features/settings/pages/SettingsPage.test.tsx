import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { ThemeProvider } from '@/shared/theme'
import { render } from '@/test/utils/render'

import { SettingsPage } from './SettingsPage'

describe('SettingsPage', () => {
    let originalMatchMediaDescriptor: PropertyDescriptor | undefined

    beforeEach(() => {
        localStorage.clear()
        originalMatchMediaDescriptor = Object.getOwnPropertyDescriptor(window, 'matchMedia')
        Object.defineProperty(window, 'matchMedia', {
            configurable: true,
            writable: true,
            value: vi.fn().mockImplementation((query: string) => ({
                matches: false,
                media: query,
                onchange: null,
                addEventListener: vi.fn(),
                removeEventListener: vi.fn(),
            })),
        })
    })

    afterEach(() => {
        if (originalMatchMediaDescriptor) {
            Object.defineProperty(window, 'matchMedia', originalMatchMediaDescriptor)
        } else {
            Reflect.deleteProperty(window, 'matchMedia')
        }
    })

    it('renders the current theme and changes it immediately', async () => {
        const user = userEvent.setup()

        render(
            <ThemeProvider defaultTheme="system" storageKey="dwmc-theme">
                <SettingsPage />
            </ThemeProvider>,
        )

        const themeSelect = screen.getByRole('combobox', { name: 'Theme' })
        expect(themeSelect).toHaveTextContent('System')
        await user.click(themeSelect)
        await user.click(await screen.findByRole('option', { name: /dark/i }))

        expect(themeSelect).toHaveTextContent('Dark')
        expect(localStorage.getItem('dwmc-theme')).toBe('dark')
    })

    it('renders each supported theme as a selectable option', () => {
        render(
            <ThemeProvider defaultTheme="system" storageKey="dwmc-theme">
                <SettingsPage />
            </ThemeProvider>,
        )

        expect(screen.getByRole('combobox', { name: 'Theme' })).toHaveTextContent('System')
    })

    it('supports changing the theme with keyboard navigation', async () => {
        const user = userEvent.setup()
        render(
            <ThemeProvider defaultTheme="system" storageKey="dwmc-theme">
                <SettingsPage />
            </ThemeProvider>,
        )

        const themeSelect = screen.getByRole('combobox', { name: 'Theme' })
        await user.tab()
        expect(themeSelect).toHaveFocus()

        await user.keyboard('{ArrowDown}')
        await screen.findByRole('listbox')
        const systemOption = await screen.findByRole('option', { name: /^System/ })
        const lightOption = screen.getByRole('option', { name: /^Light/ })
        const darkOption = screen.getByRole('option', { name: /^Dark/ })

        await waitFor(() => {
            expect(systemOption).toHaveAttribute('data-highlighted')
            expect(systemOption).toHaveFocus()
        })
        await user.keyboard('{ArrowDown}')
        await waitFor(() => {
            expect(lightOption).toHaveAttribute('data-highlighted')
            expect(lightOption).toHaveFocus()
        })
        await user.keyboard('{ArrowDown}')
        await waitFor(() => {
            expect(darkOption).toHaveAttribute('data-highlighted')
            expect(darkOption).toHaveFocus()
        })
        await user.keyboard('{Enter}')

        await waitFor(() => expect(themeSelect).toHaveTextContent('Dark'))
        await waitFor(() => expect(document.documentElement).toHaveClass('dark'))
        await waitFor(() => expect(screen.queryByRole('listbox')).not.toBeInTheDocument())
        expect(themeSelect).toHaveFocus()
        expect(localStorage.getItem('dwmc-theme')).toBe('dark')
    })
})
