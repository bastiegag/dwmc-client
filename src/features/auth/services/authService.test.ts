import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { authService, validateEnv } from '@/features/auth/services'

import { supabase } from '@/lib/supabase'

afterEach(() => {
    vi.restoreAllMocks()
    vi.unstubAllEnvs()
})

describe('authService', () => {
    describe('login', () => {
        it('returns user and session for valid credentials', async () => {
            const result = await authService.login({
                email: 'test@example.com',
                password: 'Password123',
            })
            expect(result.user).not.toBeNull()
            expect(result.session).not.toBeNull()
        })

        it('throws for invalid credentials', async () => {
            await expect(
                authService.login({ email: 'test@example.com', password: 'wrongpassword' }),
            ).rejects.toThrow()
        })

        it('does not expose the provider error message', async () => {
            vi.spyOn(supabase.auth, 'signInWithPassword').mockResolvedValueOnce({
                data: { user: null, session: null },
                error: { message: 'provider internals: secret database detail' } as never,
            })

            await expect(
                authService.login({ email: 'test@example.com', password: 'wrongpassword' }),
            ).rejects.toMatchObject({
                message: 'Something went wrong. Please try again.',
                code: 'AUTH_FAILED',
            })
        })

        it('maps invalid credentials to a stable message', async () => {
            vi.spyOn(supabase.auth, 'signInWithPassword').mockResolvedValueOnce({
                data: { user: null, session: null },
                error: Object.assign(new Error('Invalid login credentials'), {
                    code: 'invalid_credentials',
                }) as never,
            })

            await expect(
                authService.login({ email: 'test@example.com', password: 'wrongpassword' }),
            ).rejects.toMatchObject({
                message: 'The email or password is incorrect.',
                code: 'INVALID_CREDENTIALS',
            })
        })
    })

    describe('signup', () => {
        beforeEach(() => {
            vi.stubEnv('VITE_FEATURE_SIGNUP', 'true')
        })

        it('does not send a registration request when signup is disabled', async () => {
            vi.stubEnv('VITE_FEATURE_SIGNUP', 'false')
            const signUp = vi.spyOn(supabase.auth, 'signUp')

            await expect(
                authService.signup({ email: 'newuser@example.com', password: 'Password123!' }),
            ).rejects.toMatchObject({
                message: 'Account registration is currently unavailable.',
                code: 'SIGNUP_DISABLED',
            })
            expect(signUp).not.toHaveBeenCalled()
        })

        it('returns user data for a new email', async () => {
            const result = await authService.signup({
                email: 'newuser@example.com',
                password: 'Password123!',
            })
            expect(result.user).not.toBeNull()
        })

        it('throws for an already-registered email', async () => {
            await expect(
                authService.signup({ email: 'existing@example.com', password: 'Password123!' }),
            ).rejects.toThrow()
        })

        it('maps duplicate emails to a stable message', async () => {
            vi.spyOn(supabase.auth, 'signUp').mockResolvedValueOnce({
                data: { user: null, session: null },
                error: { message: 'User already registered' } as never,
            })

            await expect(
                authService.signup({ email: 'existing@example.com', password: 'Password123!' }),
            ).rejects.toMatchObject({
                message: 'An account with this email already exists.',
                code: 'EMAIL_IN_USE',
            })
        })

        it('redirects confirmed users to the protected dashboard', async () => {
            const signUp = vi.spyOn(supabase.auth, 'signUp')
            await authService.signup({ email: 'newuser@example.com', password: 'Password123!' })
            expect(signUp).toHaveBeenCalledWith({
                email: 'newuser@example.com',
                password: 'Password123!',
                options: { emailRedirectTo: `${import.meta.env.VITE_APP_URL}/dashboard` },
            })
        })

        it.each([
            ['missing special character', 'special character required'],
            ['another weak-password reason', 'password found in breach database'],
        ])('maps %s without exposing provider details', async (_reason, providerMessage) => {
            vi.spyOn(supabase.auth, 'signUp').mockResolvedValueOnce({
                data: { user: null, session: null },
                error: { code: 'weak_password', message: providerMessage } as never,
            })

            await expect(
                authService.signup({ email: 'newuser@example.com', password: 'Password123!' }),
            ).rejects.toMatchObject({
                message:
                    'This password does not meet the security requirements. Please choose a stronger password.',
                code: 'WEAK_PASSWORD',
            })
        })
    })

    describe('forgotPassword', () => {
        it('resolves without throwing', async () => {
            await expect(authService.forgotPassword('test@example.com')).resolves.toBeUndefined()
        })

        it('restricts the recovery redirect to the configured app origin', async () => {
            const resetPasswordForEmail = vi.spyOn(supabase.auth, 'resetPasswordForEmail')

            await authService.forgotPassword('test@example.com')

            expect(resetPasswordForEmail).toHaveBeenCalledWith('test@example.com', {
                redirectTo: `${import.meta.env.VITE_APP_URL}/reset-password`,
            })
        })

        it('maps provider failures to a stable recovery message', async () => {
            vi.spyOn(supabase.auth, 'resetPasswordForEmail').mockResolvedValueOnce({
                data: {},
                error: { message: 'provider reset failure' } as never,
            })

            await expect(authService.forgotPassword('test@example.com')).rejects.toMatchObject({
                message: 'We could not send a password reset link. Please try again.',
                code: 'RECOVERY_FAILED',
            })
        })
    })

    describe('resetPassword', () => {
        it('returns updated user data', async () => {
            const result = await authService.resetPassword('NewPassword123!')
            expect(result.user).not.toBeNull()
            expect(result.user?.email).toBe('test@example.com')
        })

        it('maps provider failures to a stable reset message', async () => {
            vi.spyOn(supabase.auth, 'updateUser').mockResolvedValueOnce({
                data: { user: null },
                error: { message: 'provider update failure' } as never,
            })

            await expect(authService.resetPassword('NewPassword123!')).rejects.toMatchObject({
                message: 'We could not update your password. Please request a new reset link.',
                code: 'RESET_FAILED',
            })
        })

        it('maps weak passwords to a stable, safe message', async () => {
            vi.spyOn(supabase.auth, 'updateUser').mockResolvedValueOnce({
                data: { user: null },
                error: {
                    code: 'weak_password',
                    message: 'Password found in breach database',
                } as never,
            })

            await expect(authService.resetPassword('NewPassword123!')).rejects.toMatchObject({
                message:
                    'This password does not meet the security requirements. Please choose a stronger password.',
                code: 'WEAK_PASSWORD',
            })
        })
    })

    describe('logout', () => {
        it('resolves without throwing', async () => {
            await expect(authService.logout()).resolves.toBeUndefined()
        })
    })

    describe('getSession', () => {
        it('returns null when there is no active session', async () => {
            const session = await authService.getSession()
            expect(session).toBeNull()
        })
    })

    describe('onAuthStateChange', () => {
        it('returns an object with a subscription that has an unsubscribe function', () => {
            const result = authService.onAuthStateChange(async () => {})
            expect(typeof result.data.subscription.unsubscribe).toBe('function')
            result.data.subscription.unsubscribe()
        })

        describe('environment validation', () => {
            it('allows loopback HTTP and relative API paths for local development', () => {
                vi.stubEnv('VITE_APP_URL', 'http://localhost:5182')
                vi.stubEnv('VITE_SUPABASE_URL', 'https://test.supabase.co')
                vi.stubEnv('VITE_API_URL', '/api/v1')

                expect(() => validateEnv()).not.toThrow()
            })

            it.each([
                ['VITE_APP_URL', 'http://staging.example.com', 'VITE_APP_URL must use HTTPS'],
                [
                    'VITE_SUPABASE_URL',
                    'http://staging.supabase.co',
                    'VITE_SUPABASE_URL must use HTTPS',
                ],
                ['VITE_API_URL', 'http://api.example.com', 'VITE_API_URL must use HTTPS'],
            ])('rejects insecure %s configuration', (name, value, message) => {
                vi.stubEnv('VITE_APP_URL', 'https://app.example.com')
                vi.stubEnv('VITE_SUPABASE_URL', 'https://test.supabase.co')
                vi.stubEnv('VITE_API_URL', '/api/v1')
                vi.stubEnv(name, value)

                expect(() => validateEnv()).toThrow(message)
            })
        })
    })
})
