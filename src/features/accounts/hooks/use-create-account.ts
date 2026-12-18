import { useMutation, useQueryClient } from '@tanstack/react-query'

import { createAccount } from '@/features/accounts/api/accounts.api'
import type { CreateAccountPayload } from '@/features/accounts/types/account.types'
import { dashboardQueryKeys } from '@/features/dashboard'

import { accountQueryKeys } from './use-accounts'

export const useCreateAccount = () => {
    const queryClient = useQueryClient()

    return useMutation({
        mutationFn: (input: CreateAccountPayload) => createAccount(input),
        onSuccess: async () => {
            await Promise.all([
                queryClient.invalidateQueries({ queryKey: accountQueryKeys.all }),
                queryClient.invalidateQueries({ queryKey: dashboardQueryKeys.lists() }),
            ])
        },
    })
}
