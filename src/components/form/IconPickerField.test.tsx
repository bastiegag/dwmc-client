import { Controller, useForm } from 'react-hook-form'

import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'

import { mockMatchMedia } from '@/test/utils/mock-match-media'
import { render, screen } from '@/test/utils/render'

import { IconPickerField, type IconPickerFieldProps } from './IconPickerField'

describe('IconPickerField', () => {
    it('labels the icon group and links descriptions and errors', () => {
        render(
            <IconPickerField
                id="account-icon"
                label="Account icon"
                value="wallet"
                onValueChange={() => undefined}
                description="Choose an icon from the finance registry."
                error="Choose an icon."
                required
            />,
        )

        const group = screen.getByRole('radiogroup', { name: 'Account icon' })
        expect(screen.getByText('Account icon').tagName).toBe('LEGEND')
        expect(screen.getByText('Account icon')).toHaveClass('text-sm', 'font-medium')
        expect(group.parentElement).toHaveClass('space-y-1.5')
        expect(group).toHaveAttribute('aria-required', 'true')
        expect(group).toHaveAttribute('aria-invalid', 'true')
        expect(group).toHaveAttribute(
            'aria-describedby',
            'account-icon-description account-icon-error',
        )
        expect(screen.getByRole('alert')).toHaveTextContent('Choose an icon.')
    })

    it('preserves registered icons and disabled state', async () => {
        const user = userEvent.setup()
        const onValueChange = vi.fn()
        const { unmount } = render(
            <IconPickerField
                id="account-icon"
                label="Account icon"
                value="wallet"
                onValueChange={onValueChange}
            />,
        )

        expect(screen.getByRole('radio', { name: 'Wallet' })).not.toHaveClass('border')
        await user.click(screen.getByRole('radio', { name: 'Dining' }))
        expect(onValueChange).toHaveBeenLastCalledWith('utensils')

        unmount()
        render(
            <IconPickerField
                id="disabled-icon"
                label="Disabled icon"
                value="wallet"
                onValueChange={() => undefined}
                disabled
            />,
        )
        expect(screen.getByRole('radio', { name: 'Wallet' })).toBeDisabled()
    })

    it('integrates with React Hook Form controlled values and refs', async () => {
        const user = userEvent.setup()
        const onSubmit = vi.fn()

        function IconForm() {
            const { control, handleSubmit } = useForm<{
                icon: NonNullable<IconPickerFieldProps['value']>
            }>({ defaultValues: { icon: 'wallet' } })
            return (
                <form onSubmit={handleSubmit(onSubmit)}>
                    <Controller
                        name="icon"
                        control={control}
                        render={({ field }) => (
                            <IconPickerField
                                id="icon"
                                label="Icon"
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

        render(<IconForm />)
        await user.click(screen.getByRole('radio', { name: 'Dining' }))
        await user.click(screen.getByRole('button', { name: 'Save' }))
        expect(onSubmit).toHaveBeenCalledWith({ icon: 'utensils' }, expect.anything())
    })

    it('searches and selects finance icons in a mobile selection drawer', async () => {
        const restoreMatchMedia = mockMatchMedia(true)
        const user = userEvent.setup()
        const onValueChange = vi.fn()
        render(
            <IconPickerField
                id="mobile-icon"
                label="Icon"
                value="wallet"
                onValueChange={onValueChange}
            />,
        )

        const trigger = screen.getByRole('button', { name: 'Icon: Wallet' })
        expect(trigger.querySelector('.lucide-wallet')).toBeInTheDocument()
        expect(trigger.querySelector('.rounded-xl')).toBeInTheDocument()
        await user.click(trigger)
        await screen.findByRole('dialog', { name: 'Choose icon' })
        await user.type(screen.getByRole('searchbox', { name: 'Search icons' }), 'dining')
        expect(screen.getByRole('radio', { name: 'Dining' })).toBeInTheDocument()
        expect(screen.queryByRole('radio', { name: 'Wallet' })).not.toBeInTheDocument()
        await user.click(screen.getByRole('radio', { name: 'Dining' }))

        expect(onValueChange).toHaveBeenCalledWith('utensils')
        expect(screen.queryByRole('dialog', { name: 'Choose icon' })).not.toBeInTheDocument()
        restoreMatchMedia()
    })

    it('can disable mobile icon search while keeping the full registry available', async () => {
        const restoreMatchMedia = mockMatchMedia(true)
        const user = userEvent.setup()
        render(
            <IconPickerField
                id="mobile-icon"
                label="Icon"
                value="wallet"
                searchable={false}
                onValueChange={() => undefined}
            />,
        )

        await user.click(screen.getByRole('button', { name: 'Icon: Wallet' }))
        await screen.findByRole('dialog', { name: 'Choose icon' })
        expect(screen.queryByRole('searchbox')).not.toBeInTheDocument()
        expect(screen.getByRole('radio', { name: 'Dining' })).toBeInTheDocument()
        expect(screen.getByRole('radio', { name: 'Wallet' })).toBeInTheDocument()
        restoreMatchMedia()
    })
})
