import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'

import { createAccount } from '@/test/fixtures/domain'
import { fireEvent, render, screen } from '@/test/utils/render'

import { AccountsSummary } from './AccountsSummary'

describe('AccountsSummary', () => {
    it('provides accessible controls to navigate between financial indicators', async () => {
        const user = userEvent.setup()
        render(<AccountsSummary accounts={[createAccount()]} />)

        const slides = screen.getByRole('group', { name: 'Financial summary slides' })
        const scrollTo = vi.fn()
        Object.defineProperty(slides, 'clientWidth', { configurable: true, value: 320 })
        Object.defineProperty(slides, 'scrollTo', { configurable: true, value: scrollTo })

        expect(screen.getByRole('group', { name: '1 of 4: Total net balance' })).toBeInTheDocument()
        expect(screen.getByRole('button', { name: 'Previous summary' })).toBeDisabled()

        await user.click(screen.getByRole('button', { name: 'Next summary' }))

        expect(scrollTo).toHaveBeenCalledWith({ left: 320, behavior: 'auto' })
        expect(
            screen.getByRole('group', { name: '2 of 4: Total positive balances' }),
        ).toBeInTheDocument()
        expect(
            screen.getByRole('button', { name: 'Show total positive balances' }),
        ).toHaveAttribute('aria-pressed', 'true')

        Object.defineProperty(slides, 'scrollLeft', { configurable: true, value: 640 })
        fireEvent.scroll(slides)
        expect(
            screen.getByRole('group', { name: '3 of 4: Total negative balances' }),
        ).toBeInTheDocument()

        await user.click(screen.getByRole('button', { name: 'Show savings goal progress' }))
        expect(
            screen.getByRole('group', { name: '4 of 4: Savings goal progress' }),
        ).toBeInTheDocument()
        expect(screen.getByRole('button', { name: 'Next summary' })).toBeDisabled()
    })
})
