import { useMutation } from '@tanstack/react-query'

import { authService } from '@/features/auth/services'
import type { SignupCredentials } from '@/features/auth/types'

export const useSignup = () => {
    const { mutateAsync, isPending, isSuccess, error } = useMutation({
        mutationFn: (credentials: Omit<SignupCredentials, 'confirmPassword'>) =>
            authService.signup(credentials),
    })
    return { signup: mutateAsync, isPending, isSuccess, error }
}
