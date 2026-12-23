import {
    AuthServiceError,
    type LoginCredentials,
    type SignupCredentials,
} from '@/features/auth/types'

import { supabase } from '@/lib/supabase'
import { featureFlags } from '@/shared/config'

type AuthOperation = 'login' | 'signup' | 'recovery' | 'reset' | 'logout' | 'session'

const getErrorDetails = (error: unknown): { code?: string; text: string } => {
    if (typeof error !== 'object' || error === null) return { text: '' }

    const details = error as { code?: unknown; message?: unknown }
    return {
        code: typeof details.code === 'string' ? details.code : undefined,
        text: typeof details.message === 'string' ? details.message.toLowerCase() : '',
    }
}

const toAuthServiceError = (error: unknown, operation: AuthOperation): AuthServiceError => {
    const { code, text } = getErrorDetails(error)

    if (
        operation === 'login' &&
        (code === 'invalid_credentials' || text.includes('invalid login'))
    ) {
        return new AuthServiceError('The email or password is incorrect.', 'INVALID_CREDENTIALS')
    }

    if (
        operation === 'signup' &&
        (code === 'user_already_exists' || text.includes('already registered'))
    ) {
        return new AuthServiceError('An account with this email already exists.', 'EMAIL_IN_USE')
    }

    if ((operation === 'signup' || operation === 'reset') && code === 'weak_password') {
        return new AuthServiceError(
            'This password does not meet the security requirements. Please choose a stronger password.',
            'WEAK_PASSWORD',
        )
    }

    if (code === 'over_request_rate_limit' || text.includes('rate limit')) {
        return new AuthServiceError(
            'Too many attempts. Please wait a moment and try again.',
            'RATE_LIMITED',
        )
    }

    if (operation === 'recovery') {
        return new AuthServiceError(
            'We could not send a password reset link. Please try again.',
            'RECOVERY_FAILED',
        )
    }

    if (operation === 'reset') {
        return new AuthServiceError(
            'We could not update your password. Please request a new reset link.',
            'RESET_FAILED',
        )
    }

    if (operation === 'logout') {
        return new AuthServiceError('We could not sign you out. Please try again.', 'LOGOUT_FAILED')
    }

    return new AuthServiceError('Something went wrong. Please try again.', 'AUTH_FAILED')
}
const isLoopbackHost = (hostname: string) =>
    hostname === 'localhost' || hostname === '127.0.0.1' || hostname === '[::1]'

const validateOrigin = (name: string, value: string, allowRelative = false): string => {
    if (allowRelative && value.startsWith('/') && !value.startsWith('//')) return value

    let origin: URL
    try {
        origin = new URL(value)
    } catch {
        throw new Error(`Invalid ${name}. Set it to an HTTPS origin or a relative API path.`)
    }

    if (
        origin.protocol !== 'https:' &&
        !(origin.protocol === 'http:' && isLoopbackHost(origin.hostname))
    ) {
        throw new Error(`${name} must use HTTPS outside local development.`)
    }

    return value.replace(/\/+$/, '')
}

const getAppUrl = () => validateOrigin('VITE_APP_URL', import.meta.env.VITE_APP_URL)

export const validateEnv = (): void => {
    getAppUrl()
    validateOrigin('VITE_SUPABASE_URL', import.meta.env.VITE_SUPABASE_URL)
    validateOrigin('VITE_API_URL', import.meta.env.VITE_API_URL, true)
}

export const authService = {
    async login({ email, password }: LoginCredentials) {
        const { data, error } = await supabase.auth.signInWithPassword({ email, password })
        if (error) throw toAuthServiceError(error, 'login')
        return data
    },

    async signup({ email, password }: Omit<SignupCredentials, 'confirmPassword'>) {
        if (!featureFlags.signup) {
            throw new AuthServiceError(
                'Account registration is currently unavailable.',
                'SIGNUP_DISABLED',
            )
        }

        const { data, error } = await supabase.auth.signUp({
            email,
            password,
            options: { emailRedirectTo: `${getAppUrl()}/dashboard` },
        })
        if (error) throw toAuthServiceError(error, 'signup')
        return data
    },

    async forgotPassword(email: string) {
        const { error } = await supabase.auth.resetPasswordForEmail(email, {
            redirectTo: `${getAppUrl()}/reset-password`,
        })
        if (error) throw toAuthServiceError(error, 'recovery')
    },

    async resetPassword(password: string) {
        const { data, error } = await supabase.auth.updateUser({ password })
        if (error) throw toAuthServiceError(error, 'reset')
        return data
    },

    async logout() {
        const { error } = await supabase.auth.signOut()
        if (error) throw toAuthServiceError(error, 'logout')
    },

    async getSession() {
        const { data, error } = await supabase.auth.getSession()
        if (error) throw toAuthServiceError(error, 'session')
        return data.session
    },

    onAuthStateChange(callback: Parameters<typeof supabase.auth.onAuthStateChange>[0]) {
        return supabase.auth.onAuthStateChange(callback)
    },
}
