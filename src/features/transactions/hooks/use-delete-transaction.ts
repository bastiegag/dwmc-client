import { useMutation, useQueryClient } from '@tanstack/react-query'

import { accountQueryKeys } from '@/features/accounts'
import { budgetQueryKeys } from '@/features/budgets/hooks'
import { dashboardQueryKeys } from '@/features/dashboard'
import { deleteTransaction } from '@/features/transactions/api/transactions.api'

import { transactionQueryKeys } from './use-transactions'

export const useDeleteTransaction = () => {
    const queryClient = useQueryClient()

    const mutation = useMutation({
        mutationFn: (id: string) => deleteTransaction(id),
        onSuccess: async (_data, id) => {
            await Promise.all([
                queryClient.invalidateQueries({ queryKey: transactionQueryKeys.lists() }),
                queryClient.invalidateQueries({ queryKey: transactionQueryKeys.overviews() }),
                queryClient.invalidateQueries({ queryKey: accountQueryKeys.all }),
                queryClient.invalidateQueries({ queryKey: budgetQueryKeys.lists() }),
                queryClient.invalidateQueries({ queryKey: dashboardQueryKeys.lists() }),
            ])
            queryClient.removeQueries({ queryKey: transactionQueryKeys.detail(id), exact: true })
        },
    })

    return mutation
}
