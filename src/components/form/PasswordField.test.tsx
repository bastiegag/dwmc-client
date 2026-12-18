import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'

import { PasswordField } from '@/components/form/PasswordField'

import { render } from '@/test/utils/render'

describe('PasswordField', () => {
    it('renders password input by default', () => {
        render(<PasswordField id="password" label="Password" />)
        expect(screen.getByLabelText('Password')).toHaveAttribute('type', 'password')
    })

    it('toggles password visibility', async () => {
        const user = userEvent.setup()
        render(<PasswordField id="password" label="Password" />)
        const toggle = screen.getByRole('button', { name: /show password/i })
        expect(toggle).toHaveAttribute('aria-pressed', 'false')
        await user.click(toggle)
        expect(screen.getByLabelText('Password')).toHaveAttribute('type', 'text')
        expect(screen.getByRole('button', { name: /hide password/i })).toHaveAttribute(
            'aria-pressed',
            'true',
        )
    })

    it('shows error message when error prop is provided', () => {
        render(<PasswordField id="password" label="Password" error="Password is required" />)
        expect(screen.getByRole('alert')).toHaveTextContent('Password is required')
    })

    it('marks input as invalid when error is present', () => {
        render(<PasswordField id="password" label="Password" error="Required" />)
        expect(screen.getByLabelText('Password')).toHaveAttribute('aria-invalid', 'true')
    })

    it('associates descriptions and errors with the password input, not its visibility button', () => {
        render(
            <PasswordField
                id="password"
                label="Password"
                description="Use at least twelve characters."
                error="Password is too short."
            />,
        )

        expect(screen.getByLabelText('Password')).toHaveAttribute(
            'aria-describedby',
            'password-description password-error',
        )
        expect(screen.getByRole('button', { name: 'Show password' })).not.toHaveAttribute(
            'aria-describedby',
        )
    })
})
