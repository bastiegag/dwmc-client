import { useMutation, useQueryClient } from '@tanstack/react-query'

import { accountQueryKeys } from '@/features/accounts'
import { budgetQueryKeys } from '@/features/budgets/hooks'
import { dashboardQueryKeys } from '@/features/dashboard'
import { createTransaction } from '@/features/transactions/api/transactions.api'
import type { CreateTransactionPayload } from '@/features/transactions/types/transaction.types'

import { transactionQueryKeys } from './use-transactions'

export const useCreateTransaction = () => {
    const queryClient = useQueryClient()

    const mutation = useMutation({
        mutationFn: (input: CreateTransactionPayload) => createTransaction(input),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: transactionQueryKeys.lists() })
            queryClient.invalidateQueries({ queryKey: transactionQueryKeys.overviews() })
            queryClient.invalidateQueries({ queryKey: accountQueryKeys.all })
            queryClient.invalidateQueries({ queryKey: budgetQueryKeys.lists() })
            queryClient.invalidateQueries({ queryKey: dashboardQueryKeys.lists() })
        },
    })

    return mutation
}
