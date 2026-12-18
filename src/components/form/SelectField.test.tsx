import { Controller, useForm } from 'react-hook-form'

import { waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { mockMatchMedia } from '@/test/utils/mock-match-media'
import { render, screen } from '@/test/utils/render'

import { SelectField } from './SelectField'

const options = [
    { value: 'checking', label: 'Checking' },
    { value: 'savings', label: 'Savings' },
]

describe('SelectField', () => {
    let restoreMatchMedia: (() => void) | undefined

    afterEach(() => {
        restoreMatchMedia?.()
        restoreMatchMedia = undefined
    })

    it('renders a labeled required select and connects description and error', () => {
        render(
            <SelectField
                id="account"
                label="Account"
                description="Choose an account."
                error="Select an account."
                options={options}
                required
            />,
        )

        const trigger = screen.getByRole('combobox', { name: 'Account' })
        expect(trigger).toHaveAttribute('aria-required', 'true')
        expect(trigger).toHaveAttribute('aria-invalid', 'true')
        expect(trigger).toHaveAttribute('aria-describedby', 'account-description account-error')
        expect(screen.getByRole('alert')).toHaveTextContent('Select an account.')
    })

    it('preserves an external name and deduplicates external description IDs', () => {
        render(
            <>
                <span id="account-help">Use a checking account.</span>
                <SelectField
                    id="account"
                    label="Account"
                    description="Choose an account."
                    aria-label="Payment account"
                    aria-describedby="account-help account-description account-help"
                    options={options}
                />
            </>,
        )

        const trigger = screen.getByRole('combobox', { name: 'Payment account' })
        expect(trigger).toHaveAttribute('aria-describedby', 'account-help account-description')
    })

    it('selects a generated grouped option with the keyboard', async () => {
        const user = userEvent.setup()
        const onValueChange = vi.fn()
        render(
            <SelectField
                id="account"
                label="Account"
                groups={[{ label: 'Cash accounts', options }]}
                onValueChange={onValueChange}
            />,
        )

        const trigger = screen.getByRole('combobox', { name: 'Account' })
        await user.tab()
        expect(trigger).toHaveFocus()
        await user.keyboard('{ArrowDown}')
        expect(await screen.findByRole('group', { name: 'Cash accounts' })).toBeInTheDocument()
        const checkingOption = screen.getByRole('option', { name: 'Checking' })
        await waitFor(() => {
            expect(checkingOption).toHaveAttribute('data-highlighted')
            expect(checkingOption).toHaveFocus()
        })
        await user.keyboard('{Enter}')

        expect(onValueChange).toHaveBeenLastCalledWith('checking', expect.anything())
        expect(trigger).toHaveTextContent('Checking')
    })

    it('preserves custom content and uncontrolled default values', () => {
        render(
            <SelectField
                id="account"
                label="Account"
                defaultValue="savings"
                options={options}
                valueLabel="Emergency savings"
            />,
        )

        expect(screen.getByRole('combobox', { name: 'Account' })).toHaveTextContent(
            'Emergency savings',
        )
    })

    it('supports React Hook Form Controller values and refs', async () => {
        const user = userEvent.setup()
        const onSubmit = vi.fn()

        function SelectForm() {
            const { control, handleSubmit } = useForm({ defaultValues: { account: 'checking' } })
            return (
                <form onSubmit={handleSubmit(onSubmit)}>
                    <Controller
                        name="account"
                        control={control}
                        render={({ field }) => (
                            <SelectField
                                id="account"
                                label="Account"
                                options={options}
                                value={field.value}
                                onValueChange={field.onChange}
                                onBlur={field.onBlur}
                                ref={field.ref}
                            />
                        )}
                    />
                    <button type="submit">Save</button>
                </form>
            )
        }

        render(<SelectForm />)
        await user.click(screen.getByRole('combobox', { name: 'Account' }))
        await user.click(await screen.findByRole('option', { name: 'Savings' }))
        await user.click(screen.getByRole('button', { name: 'Save' }))

        expect(onSubmit).toHaveBeenCalledWith({ account: 'savings' }, expect.anything())
    })

    it('uses the selection drawer on mobile and returns focus after selection', async () => {
        restoreMatchMedia = mockMatchMedia(true)
        const user = userEvent.setup()
        const onValueChange = vi.fn()

        render(
            <SelectField
                id="mobile-account"
                label="Account"
                options={options}
                value="checking"
                onValueChange={onValueChange}
            />,
        )

        const trigger = screen.getByRole('button', { name: 'Account: Checking' })
        await user.click(trigger)
        const drawer = await screen.findByRole('dialog', { name: 'Select account' })
        expect(drawer).toBeInTheDocument()
        const selectedOption = screen.getByRole('radio', { name: 'Checking' })
        expect(selectedOption).toHaveClass('border-0', 'min-h-11')
        expect(selectedOption.querySelector('.lucide-check')).toBeInTheDocument()
        expect(
            screen.getByRole('radio', { name: 'Savings' }).querySelector('.lucide-check'),
        ).not.toBeInTheDocument()

        await user.click(screen.getByRole('radio', { name: 'Checking' }))
        expect(onValueChange).not.toHaveBeenCalled()
        expect(screen.queryByRole('dialog', { name: 'Select account' })).not.toBeInTheDocument()

        await user.click(trigger)
        await user.click(screen.getByRole('radio', { name: 'Savings' }))

        expect(onValueChange).toHaveBeenCalledWith('savings', expect.anything())
        expect(screen.queryByRole('dialog', { name: 'Select account' })).not.toBeInTheDocument()
        expect(trigger).toHaveFocus()
    })

    it('keeps keyboard navigation pending until an option is activated on mobile', async () => {
        restoreMatchMedia = mockMatchMedia(true)
        const user = userEvent.setup()
        const onValueChange = vi.fn()

        render(
            <SelectField
                id="mobile-account-keyboard"
                label="Account"
                options={[...options, { value: 'credit', label: 'Credit card' }]}
                value="checking"
                onValueChange={onValueChange}
            />,
        )

        const trigger = screen.getByRole('button', { name: 'Account: Checking' })
        await user.click(trigger)
        const drawer = await screen.findByRole('dialog', { name: 'Select account' })
        const checking = screen.getByRole('radio', { name: 'Checking' })
        const savings = screen.getByRole('radio', { name: 'Savings' })
        checking.focus()

        await user.keyboard('{ArrowDown}')

        expect(drawer).toBeInTheDocument()
        expect(savings).toHaveAttribute('aria-checked', 'true')
        expect(onValueChange).not.toHaveBeenCalled()

        await user.keyboard('{Escape}')
        expect(trigger).toHaveFocus()
        expect(trigger).toHaveTextContent('Checking')
        expect(onValueChange).not.toHaveBeenCalled()

        await user.click(trigger)
        screen.getByRole('radio', { name: 'Checking' }).focus()
        await user.keyboard('{ArrowDown}{Enter}')

        expect(onValueChange).toHaveBeenLastCalledWith('savings', expect.anything())
        expect(screen.queryByRole('dialog', { name: 'Select account' })).not.toBeInTheDocument()
        expect(trigger).toHaveFocus()
    })

    it('associates validation state with the mobile trigger and selection group', async () => {
        restoreMatchMedia = mockMatchMedia(true)
        const user = userEvent.setup()

        render(
            <SelectField
                id="mobile-account"
                label="Account"
                description="Choose an active account."
                error="Select an account."
                required
                options={options}
            />,
        )

        const trigger = screen.getByRole('button', { name: 'Account: Select an option' })
        expect(trigger).toHaveAttribute(
            'aria-describedby',
            'mobile-account-description mobile-account-error',
        )
        expect(trigger).toHaveAttribute('data-invalid', 'true')

        await user.click(trigger)
        const group = screen.getByRole('radiogroup', { name: 'Account' })
        expect(group).toHaveAttribute(
            'aria-describedby',
            'mobile-account-description mobile-account-error',
        )
        expect(group).toHaveAttribute('aria-invalid', 'true')
        expect(group).toHaveAttribute('aria-required', 'true')
    })

    it('preserves disabled options in the mobile selection drawer', async () => {
        restoreMatchMedia = mockMatchMedia(true)
        const user = userEvent.setup()

        render(
            <SelectField
                id="mobile-account-disabled"
                label="Account"
                options={[...options, { value: 'closed', label: 'Closed', disabled: true }]}
            />,
        )

        await user.click(screen.getByRole('button', { name: 'Account: Select an option' }))
        await screen.findByRole('dialog', { name: 'Select account' })
        expect(screen.getByRole('radio', { name: 'Closed' })).toBeDisabled()
    })

    it('supports explicit mobile search visibility and clears a disabled query', async () => {
        restoreMatchMedia = mockMatchMedia(true)
        const user = userEvent.setup()
        const { rerender } = render(
            <SelectField
                id="searchable-account"
                label="Account"
                options={options}
                searchable
                search={{ label: 'Find accounts' }}
            />,
        )

        await user.click(screen.getByRole('button', { name: 'Account: Select an option' }))
        await user.type(screen.getByRole('searchbox', { name: 'Find accounts' }), 'sav')
        expect(screen.getByRole('radio', { name: 'Savings' })).toBeInTheDocument()
        expect(screen.queryByRole('radio', { name: 'Checking' })).not.toBeInTheDocument()

        rerender(
            <SelectField
                id="searchable-account"
                label="Account"
                options={options}
                searchable={false}
                search={{ label: 'Find accounts' }}
            />,
        )

        expect(screen.queryByRole('searchbox')).not.toBeInTheDocument()
        expect(screen.getByRole('radio', { name: 'Checking' })).toBeInTheDocument()
        expect(screen.getByRole('radio', { name: 'Savings' })).toBeInTheDocument()
    })
})
