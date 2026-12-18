import { useMutation, useQueryClient } from '@tanstack/react-query'

import { createBudget } from '@/features/budgets/api/budgets.api'
import type { CreateBudgetPayload } from '@/features/budgets/types/budget.types'
import { dashboardQueryKeys } from '@/features/dashboard'

import { budgetQueryKeys } from './use-budgets'

export const useCreateBudget = () => {
    const queryClient = useQueryClient()

    return useMutation({
        mutationFn: (input: CreateBudgetPayload) => createBudget(input),
        onSuccess: async (_data, input) => {
            await Promise.all([
                queryClient.invalidateQueries({
                    queryKey: budgetQueryKeys.list({ month: input.month }),
                }),
                queryClient.invalidateQueries({ queryKey: dashboardQueryKeys.lists() }),
            ])
        },
    })
}
