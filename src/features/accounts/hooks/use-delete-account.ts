import { useMutation, useQueryClient } from '@tanstack/react-query'

import { deleteAccount } from '@/features/accounts/api/accounts.api'
import { dashboardQueryKeys } from '@/features/dashboard'
import { transactionQueryKeys } from '@/features/transactions/queries'

import { accountQueryKeys } from './use-accounts'

export const useDeleteAccount = () => {
    const queryClient = useQueryClient()

    return useMutation({
        mutationFn: (id: string) => deleteAccount(id),
        onSuccess: async (_data, id) => {
            await Promise.all([
                queryClient.invalidateQueries({ queryKey: accountQueryKeys.lists() }),
                queryClient.invalidateQueries({ queryKey: transactionQueryKeys.all }),
                queryClient.invalidateQueries({ queryKey: dashboardQueryKeys.lists() }),
            ])
            queryClient.removeQueries({ queryKey: accountQueryKeys.detail(id), exact: true })
        },
    })
}
