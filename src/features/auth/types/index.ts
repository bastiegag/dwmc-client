import type { Session, User } from '@supabase/supabase-js'

export type { Session, User }

export type AuthServiceErrorCode =
    | 'INVALID_CREDENTIALS'
    | 'EMAIL_IN_USE'
    | 'RATE_LIMITED'
    | 'RECOVERY_FAILED'
    | 'RESET_FAILED'
    | 'WEAK_PASSWORD'
    | 'LOGOUT_FAILED'
    | 'SIGNUP_DISABLED'
    | 'AUTH_FAILED'

export class AuthServiceError extends Error {
    readonly code?: AuthServiceErrorCode

    constructor(message: string, code?: AuthServiceErrorCode) {
        super(message)
        this.name = 'AuthServiceError'
        this.code = code
    }
}

export interface LoginCredentials {
    email: string
    password: string
}

export interface SignupCredentials {
    email: string
    password: string
    confirmPassword: string
}
