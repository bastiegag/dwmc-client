import { useMutation } from '@tanstack/react-query'

import { toast } from 'sonner'

import { authService } from '@/features/auth/services'

export const useForgotPassword = () => {
    const { mutateAsync, isPending, isSuccess, error } = useMutation({
        mutationFn: (email: string) => authService.forgotPassword(email),
        onSuccess: () => {
            toast.success('Reset link sent', {
                description: 'Check your email for the reset link.',
            })
        },
    })
    return { forgotPassword: mutateAsync, isPending, isSuccess, error }
}
