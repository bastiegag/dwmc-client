import { useLocation, useNavigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'

import { FormError, PasswordField, TextField } from '@/components/form'
import { AppLink, Button } from '@/components/ui'

import { useLogin } from '@/features/auth/hooks'
import { type LoginInput, loginSchema } from '@/features/auth/schemas'

import { featureFlags } from '@/shared/config'

type ReturnLocation = string | { pathname?: string; search?: string; hash?: string }
type LoginFormProps = { showSignupLink?: boolean }

const getDestination = (state: unknown): string => {
    const from = (state as { from?: ReturnLocation } | null)?.from

    if (typeof from === 'string') return from || '/dashboard'
    if (!from) return '/dashboard'

    return `${from.pathname ?? ''}${from.search ?? ''}${from.hash ?? ''}` || '/dashboard'
}

export const LoginForm = ({ showSignupLink = featureFlags.signup }: LoginFormProps) => {
    const navigate = useNavigate()
    const location = useLocation()
    const { login, isPending } = useLogin()
    const destination = getDestination(location.state)

    const {
        register,
        handleSubmit,
        formState: { errors },
        setError,
    } = useForm<LoginInput>({
        resolver: zodResolver(loginSchema),
        shouldFocusError: true,
    })

    const onSubmit = async (data: LoginInput) => {
        try {
            await login(data)
            navigate(destination, { replace: true })
        } catch (err) {
            if (err instanceof Error) setError('root', { message: err.message })
        }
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
                autoComplete="current-password"
                error={errors.password?.message}
                required
                {...register('password')}
            />
            <p className="text-center text-sm">
                <AppLink to="/forgot-password">Forgot your password?</AppLink>
            </p>
            <Button
                type="submit"
                className="w-full"
                color="primary"
                isLoading={isPending}
                loadingText="Signing in..."
            >
                Sign in
            </Button>
            {showSignupLink && (
                <p className="text-center text-sm">
                    Don&apos;t have an account? <AppLink to="/signup">Sign up</AppLink>
                </p>
            )}
        </form>
    )
}
