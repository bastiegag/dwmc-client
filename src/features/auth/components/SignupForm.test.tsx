import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { axe } from 'vitest-axe'

import { SignupForm } from '@/features/auth/components/SignupForm'
import { useSignup } from '@/features/auth/hooks'
import { AuthServiceError } from '@/features/auth/types'

import { MonthLocationProbe, render, screen, waitFor } from '@/test/utils/render'

vi.mock('@/features/auth/hooks', () => ({
    useSignup: vi.fn(),
}))

describe('SignupForm', () => {
    beforeEach(() => {
        vi.clearAllMocks()
        vi.mocked(useSignup).mockReturnValue({
            signup: vi.fn().mockResolvedValue(undefined),
            isPending: false,
            isSuccess: false,
            error: null,
        })
    })

    it('renders email, password, and confirm-password fields', () => {
        render(<SignupForm />)
        expect(screen.getByLabelText(/email/i)).toBeInTheDocument()
        expect(screen.getByLabelText(/^password/i)).toBeInTheDocument()
        expect(screen.getByLabelText(/confirm password/i)).toBeInTheDocument()
    })

    it('renders a "Create account" submit button', () => {
        render(<SignupForm />)
        expect(screen.getByRole('button', { name: /create account/i })).toBeInTheDocument()
    })

    it('renders a link to /login', () => {
        render(<SignupForm />)
        expect(screen.getByRole('link', { name: /sign in/i })).toBeInTheDocument()
    })

    it('shows password requirements before submission', () => {
        render(<SignupForm />)
        expect(
            screen.getByText(
                /use at least 8 characters, including an uppercase letter, a lowercase letter, a number and a special character/i,
            ),
        ).toBeInTheDocument()
    })

    it('rejects a password without a special character before calling auth', async () => {
        const signup = vi.fn()
        vi.mocked(useSignup).mockReturnValue({
            signup,
            isPending: false,
            isSuccess: false,
            error: null,
        })
        const user = userEvent.setup()
        render(<SignupForm />)
        await user.type(screen.getByLabelText(/email/i), 'new@example.com')
        await user.type(screen.getByLabelText(/^password/i), 'Password123')
        await user.type(screen.getByLabelText(/confirm password/i), 'Password123')
        await user.click(screen.getByRole('button', { name: /create account/i }))

        expect(
            await screen.findByText(/password must contain at least one special character/i),
        ).toBeInTheDocument()
        expect(signup).not.toHaveBeenCalled()
    })

    it('shows a validation error when passwords do not match', async () => {
        const user = userEvent.setup()
        render(<SignupForm />)
        await user.type(screen.getByLabelText(/email/i), 'new@example.com')
        await user.type(screen.getByLabelText(/^password/i), 'Password123!')
        await user.type(screen.getByLabelText(/confirm password/i), 'Different123')
        await user.click(screen.getByRole('button', { name: /create account/i }))
        await waitFor(() => {
            expect(screen.getByText(/passwords do not match/i)).toBeInTheDocument()
        })
    })

    it('shows focused email-verification success feedback with a login link', () => {
        vi.mocked(useSignup).mockReturnValue({
            signup: vi.fn().mockResolvedValue(undefined),
            isPending: false,
            isSuccess: true,
            error: null,
        })
        render(<SignupForm />)
        expect(screen.getByRole('status')).toHaveFocus()
        expect(
            screen.getByText(/please check your email to verify your account before signing in/i),
        ).toBeInTheDocument()
        expect(screen.queryByRole('button', { name: /create account/i })).not.toBeInTheDocument()
        expect(screen.getByRole('link', { name: /back to sign in/i })).toHaveAttribute(
            'href',
            '/login',
        )
    })

    it('redirects to the dashboard when signup returns an authenticated session', async () => {
        vi.mocked(useSignup).mockReturnValue({
            signup: vi.fn().mockResolvedValue({ session: { user: { id: 'user-1' } } }),
            isPending: false,
            isSuccess: false,
            error: null,
        })
        const user = userEvent.setup()
        render(
            <>
                <SignupForm />
                <MonthLocationProbe />
            </>,
        )
        await user.type(screen.getByLabelText(/email/i), 'new@example.com')
        await user.type(screen.getByLabelText(/^password/i), 'Password123!')
        await user.type(screen.getByLabelText(/confirm password/i), 'Password123!')
        await user.click(screen.getByRole('button', { name: /create account/i }))
        await waitFor(() => {
            expect(screen.getByTestId('location-probe')).toHaveTextContent('/dashboard')
        })
        expect(screen.queryByText(/verify your account before signing in/i)).not.toBeInTheDocument()
    })

    it('shows loading text when isPending is true', async () => {
        vi.mocked(useSignup).mockReturnValue({
            signup: vi.fn(),
            isPending: true,
            isSuccess: false,
            error: null,
        })
        render(<SignupForm />)
        expect(screen.getByText(/creating account/i)).toBeInTheDocument()
    })

    it('has no accessibility violations', async () => {
        const { container } = render(<SignupForm />)
        expect((await axe(container)).violations).toHaveLength(0)
    })

    it('links email validation error to the field via aria attributes', async () => {
        vi.mocked(useSignup).mockReturnValue({
            signup: vi.fn().mockResolvedValue(undefined),
            isPending: false,
            isSuccess: false,
            error: null,
        })
        const user = userEvent.setup()
        render(<SignupForm />)
        await user.click(screen.getByRole('button', { name: /create account/i }))
        await waitFor(() => {
            const emailInput = screen.getByLabelText(/email/i)
            expect(emailInput).toHaveAttribute('aria-invalid', 'true')
            expect(emailInput).toHaveAttribute('aria-describedby', 'email-error')
            expect(emailInput).toHaveFocus()
        })
    })

    it('server error renders as an accessible alert', async () => {
        vi.mocked(useSignup).mockReturnValue({
            signup: vi.fn().mockRejectedValue(new Error('User already registered')),
            isPending: false,
            isSuccess: false,
            error: null,
        })
        const user = userEvent.setup()
        render(<SignupForm />)
        await user.type(screen.getByLabelText(/email/i), 'existing@example.com')
        await user.type(screen.getByLabelText(/^password/i), 'Password123!')
        await user.type(screen.getByLabelText(/confirm password/i), 'Password123!')
        await user.click(screen.getByRole('button', { name: /create account/i }))
        await waitFor(() => {
            const alert = screen.getByRole('alert')
            expect(alert).toBeInTheDocument()
            expect(alert).toHaveTextContent(/user already registered/i)
        })
    })

    it('shows weak-password server errors on the password field and focuses it', async () => {
        vi.mocked(useSignup).mockReturnValue({
            signup: vi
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
        render(<SignupForm />)
        await user.type(screen.getByLabelText(/email/i), 'new@example.com')
        await user.type(screen.getByLabelText(/^password/i), 'Password123!')
        await user.type(screen.getByLabelText(/confirm password/i), 'Password123!')
        await user.click(screen.getByRole('button', { name: /create account/i }))

        const password = await screen.findByLabelText(/^password/i)
        expect(password).toHaveAttribute('aria-invalid', 'true')
        expect(password).toHaveFocus()
        expect(password).toHaveAccessibleDescription(
            /this password does not meet the security requirements/i,
        )
    })
})
