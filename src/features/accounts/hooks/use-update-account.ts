import { useMutation, useQueryClient } from '@tanstack/react-query'

import { updateAccount } from '@/features/accounts/api/accounts.api'
import type { UpdateAccountPayload } from '@/features/accounts/types/account.types'
import { dashboardQueryKeys } from '@/features/dashboard'
import { transactionQueryKeys } from '@/features/transactions'

import { accountQueryKeys } from './use-accounts'

export const useUpdateAccount = () => {
    const queryClient = useQueryClient()

    return useMutation({
        mutationFn: ({ id, input }: { id: string; input: UpdateAccountPayload }) =>
            updateAccount(id, input),
        onSuccess: async () => {
            const invalidations = [
                queryClient.invalidateQueries({ queryKey: accountQueryKeys.all }),
                queryClient.invalidateQueries({ queryKey: dashboardQueryKeys.lists() }),
                queryClient.invalidateQueries({ queryKey: transactionQueryKeys.all }),
            ]

            await Promise.all(invalidations)
        },
    })
}
