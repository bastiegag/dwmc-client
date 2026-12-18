import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { axe } from 'vitest-axe'

import { ResetPasswordForm } from '@/features/auth/components/ResetPasswordForm'
import { useResetPassword } from '@/features/auth/hooks'
import { AuthServiceError } from '@/features/auth/types'

import { render, screen, waitFor } from '@/test/utils/render'

vi.mock('@/features/auth/hooks', () => ({
    useResetPassword: vi.fn(),
}))

describe('ResetPasswordForm', () => {
    beforeEach(() => {
        vi.clearAllMocks()
        vi.mocked(useResetPassword).mockReturnValue({
            resetPassword: vi.fn().mockResolvedValue(undefined),
            isPending: false,
            isSuccess: false,
            error: null,
        })
    })

    it('renders new-password and confirm-new-password fields', () => {
        render(<ResetPasswordForm />)
        expect(screen.getByLabelText(/^new password/i)).toBeInTheDocument()
        expect(screen.getByLabelText(/confirm new password/i)).toBeInTheDocument()
    })

    it('renders an "Update password" button', () => {
        render(<ResetPasswordForm />)
        expect(screen.getByRole('button', { name: /update password/i })).toBeInTheDocument()
    })

    it('shows password requirements before submission', () => {
        render(<ResetPasswordForm />)
        expect(
            screen.getByText(
                /use at least 8 characters, including an uppercase letter, a lowercase letter, a number and a special character/i,
            ),
        ).toBeInTheDocument()
    })

    it('shows a validation error when passwords do not match', async () => {
        const user = userEvent.setup()
        render(<ResetPasswordForm />)
        await user.type(screen.getByLabelText(/^new password/i), 'Password123!')
        await user.type(screen.getByLabelText(/confirm new password/i), 'Different123')
        await user.click(screen.getByRole('button', { name: /update password/i }))
        await waitFor(() => {
            expect(screen.getByText(/passwords do not match/i)).toBeInTheDocument()
        })
    })

    it('shows a success alert when isSuccess is true', () => {
        vi.mocked(useResetPassword).mockReturnValue({
            resetPassword: vi.fn(),
            isPending: false,
            isSuccess: true,
            error: null,
        })
        render(<ResetPasswordForm />)
        expect(screen.getByRole('status')).toHaveFocus()
        expect(screen.getByText(/password updated successfully/i)).toBeInTheDocument()
    })

    it('shows loading text when isPending is true', async () => {
        vi.mocked(useResetPassword).mockReturnValue({
            resetPassword: vi.fn(),
            isPending: true,
            isSuccess: false,
            error: null,
        })
        render(<ResetPasswordForm />)
        expect(screen.getByText(/updating password/i)).toBeInTheDocument()
    })

    it('has no accessibility violations', async () => {
        const { container } = render(<ResetPasswordForm />)
        expect((await axe(container)).violations).toHaveLength(0)
    })

    it('marks password field as invalid and links error when validation fails', async () => {
        vi.mocked(useResetPassword).mockReturnValue({
            resetPassword: vi.fn(),
            isPending: false,
            isSuccess: false,
            error: null,
        })
        const user = userEvent.setup()
        render(<ResetPasswordForm />)
        await user.click(screen.getByRole('button', { name: /update password/i }))
        await waitFor(() => {
            const passwordInput = screen.getByLabelText(/^new password/i)
            expect(passwordInput).toHaveAttribute('aria-invalid', 'true')
            expect(passwordInput).toHaveAttribute(
                'aria-describedby',
                'password-description password-error',
            )
            expect(passwordInput).toHaveFocus()
        })
    })

    it('shows weak-password server errors on the password field and focuses it', async () => {
        vi.mocked(useResetPassword).mockReturnValue({
            resetPassword: vi
                .fn()
                .mockRejectedValue(
                    new AuthServiceError(
                        'This password does not meet the security requirements. Please choose a stronger password.',
                        'WEAK_PASSWORD',
                    ),
                ),
            isPending: false,
            isSuccess: false,
            error: null,
        })
        const user = userEvent.setup()
        render(<ResetPasswordForm />)
        await user.type(screen.getByLabelText(/^new password/i), 'NewPassword123!')
        await user.type(screen.getByLabelText(/confirm new password/i), 'NewPassword123!')
        await user.click(screen.getByRole('button', { name: /update password/i }))

        const password = await screen.findByLabelText(/^new password/i)
        expect(password).toHaveAttribute('aria-invalid', 'true')
        expect(password).toHaveFocus()
        expect(password).toHaveAccessibleDescription(
            /this password does not meet the security requirements/i,
        )
    })
})
