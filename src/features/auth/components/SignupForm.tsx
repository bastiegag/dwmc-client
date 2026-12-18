import { useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'

import { FormError, PasswordField, TextField } from '@/components/form'
import { Alert, AppLink, Button } from '@/components/ui'

import { useSignup } from '@/features/auth/hooks'
import {
    passwordRequirementsDescription,
    type SignupInput,
    signupSchema,
} from '@/features/auth/schemas'
import { AuthServiceError } from '@/features/auth/types'

export const SignupForm = () => {
    const navigate = useNavigate()
    const { signup, isPending, isSuccess } = useSignup()
    const successRef = useRef<HTMLDivElement>(null)

    useEffect(() => {
        successRef.current?.focus()
    }, [isSuccess])

    const {
        register,
        handleSubmit,
        formState: { errors },
        clearErrors,
        setError,
    } = useForm<SignupInput>({
        resolver: zodResolver(signupSchema),
        shouldFocusError: true,
    })

    const onSubmit = async (data: SignupInput) => {
        clearErrors()
        try {
            const result = await signup({ email: data.email, password: data.password })
            if (result && 'session' in result && result.session) {
                navigate('/dashboard', { replace: true })
                return
            }
        } catch (err) {
            if (err instanceof AuthServiceError && err.code === 'WEAK_PASSWORD') {
                setError(
                    'password',
                    { type: 'server', message: err.message },
                    { shouldFocus: true },
                )
                return
            }
            if (err instanceof Error) setError('root', { message: err.message })
        }
    }

    if (isSuccess) {
        return (
            <div className="space-y-4">
                <Alert
                    ref={successRef}
                    role="status"
                    tabIndex={-1}
                    variant="success"
                    description="Account created! Please check your email to verify your account before signing in."
                />
                <p className="text-center text-sm">
                    <AppLink to="/login">Back to sign in</AppLink>
                </p>
            </div>
        )
    }

    return (
        <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
            <FormError message={errors.root?.message} />
            <TextField
                id="email"
                label="Email"
                type="email"
                autoComplete="email"
                placeholder="you@example.com"
                error={errors.email?.message}
                required
                {...register('email')}
            />
            <PasswordField
                id="password"
                label="Password"
                autoComplete="new-password"
                description={passwordRequirementsDescription}
                error={errors.password?.message}
                required
                {...register('password')}
            />
            <PasswordField
                id="confirmPassword"
                label="Confirm Password"
                autoComplete="new-password"
                error={errors.confirmPassword?.message}
                required
                {...register('confirmPassword')}
            />
            <Button
                type="submit"
                className="w-full"
                color="primary"
                isLoading={isPending}
                loadingText="Creating account..."
            >
                Create account
            </Button>
            <p className="text-center text-sm">
                Already have an account? <AppLink to="/login">Sign in</AppLink>
            </p>
        </form>
    )
}
