import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'

import { mockMatchMedia } from '@/test/utils/mock-match-media'
import { render, screen } from '@/test/utils/render'

import { DateNavigatorField } from './DateNavigatorField'

describe('DateNavigatorField', () => {
    it('supports the transaction presentation without changing date behavior', () => {
        render(
            <DateNavigatorField
                id="date"
                label="Date"
                date={new Date(2026, 5, 1)}
                onSelect={() => undefined}
                presentation="transaction"
            />,
        )

        expect(screen.getByRole('button', { name: /Choose transaction date/ })).toHaveClass(
            'border-b-0',
            'rounded-none',
        )
        expect(screen.getByText('Date').parentElement).toHaveClass('border-b', 'border-border/60')
    })
    it('steps through local dates across month, leap-year, and year boundaries', async () => {
        const user = userEvent.setup()
        const onSelect = vi.fn()
        const { rerender } = render(
            <DateNavigatorField
                id="transaction-date"
                label="Date"
                date={new Date(2026, 0, 31)}
                onSelect={onSelect}
            />,
        )

        await user.click(screen.getByRole('button', { name: 'Next day' }))
        expect(onSelect).toHaveBeenLastCalledWith(new Date(2026, 1, 1))

        rerender(
            <DateNavigatorField
                id="transaction-date"
                label="Date"
                date={new Date(2024, 1, 28)}
                onSelect={onSelect}
            />,
        )
        await user.click(screen.getByRole('button', { name: 'Next day' }))
        expect(onSelect).toHaveBeenLastCalledWith(new Date(2024, 1, 29))

        rerender(
            <DateNavigatorField
                id="transaction-date"
                label="Date"
                date={new Date(2026, 11, 31)}
                onSelect={onSelect}
            />,
        )
        await user.click(screen.getByRole('button', { name: 'Next day' }))
        expect(onSelect).toHaveBeenLastCalledWith(new Date(2027, 0, 1))
        await user.click(screen.getByRole('button', { name: 'Previous day' }))
        expect(onSelect).toHaveBeenLastCalledWith(new Date(2026, 11, 30))
    })

    it('exposes the selected date, field description, and validation state accessibly', () => {
        render(
            <DateNavigatorField
                id="transaction-date"
                label="Date"
                date={new Date(2026, 5, 14)}
                onSelect={() => undefined}
                description="Choose the transaction date."
                error="A date is required."
                required
            />,
        )

        const trigger = screen.getByRole('button', {
            name: 'Choose transaction date: Sunday, June 14th, 2026',
        })
        expect(trigger).toHaveAttribute('data-invalid', 'true')
        expect(trigger).toHaveAttribute('data-required', 'true')
        expect(trigger).toHaveAttribute(
            'aria-describedby',
            'transaction-date-description transaction-date-error transaction-date-required',
        )
        expect(screen.getByRole('alert')).toHaveTextContent('A date is required.')
    })

    it('disables navigation into disabled dates and when the field is disabled', () => {
        const { rerender } = render(
            <DateNavigatorField
                id="transaction-date"
                label="Date"
                date={new Date(2026, 5, 14)}
                onSelect={() => undefined}
                isDateDisabled={(date) => date.getDate() === 15}
            />,
        )

        expect(screen.getByRole('button', { name: 'Next day' })).toBeDisabled()
        expect(screen.getByRole('button', { name: 'Previous day' })).toBeEnabled()

        rerender(
            <DateNavigatorField
                id="transaction-date"
                label="Date"
                date={new Date(2026, 5, 14)}
                onSelect={() => undefined}
                disabled
            />,
        )
        expect(screen.getByRole('button', { name: 'Previous day' })).toBeDisabled()
        expect(screen.getByRole('button', { name: 'Next day' })).toBeDisabled()
        expect(screen.getByRole('button', { name: /Choose transaction date:/ })).toBeDisabled()
    })

    it('opens the mobile calendar and restores focus after selecting a day', async () => {
        const restoreMatchMedia = mockMatchMedia(true)
        const user = userEvent.setup()
        const onSelect = vi.fn()

        render(
            <DateNavigatorField
                id="transaction-date"
                label="Date"
                date={new Date(2026, 5, 14)}
                onSelect={onSelect}
            />,
        )

        const trigger = screen.getByRole('button', { name: /Choose transaction date:/ })
        await user.click(trigger)
        await screen.findByRole('dialog', { name: 'Choose date' })
        await user.click(await screen.findByRole('button', { name: /June 15th, 2026/ }))

        expect(onSelect).toHaveBeenCalledWith(new Date(2026, 5, 15))
        expect(screen.queryByRole('dialog', { name: 'Choose date' })).not.toBeInTheDocument()
        expect(trigger).toHaveFocus()
        restoreMatchMedia()
    })
})
