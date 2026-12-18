import { useMutation, useQueryClient } from '@tanstack/react-query'

import { updateBudget } from '@/features/budgets/api/budgets.api'
import type { UpdateBudgetPayload } from '@/features/budgets/types/budget.types'
import { dashboardQueryKeys } from '@/features/dashboard'

import { budgetQueryKeys } from './use-budgets'

export const useUpdateBudget = () => {
    const queryClient = useQueryClient()

    return useMutation({
        mutationFn: ({ id, input }: { id: string; month: string; input: UpdateBudgetPayload }) =>
            updateBudget(id, input),
        onSuccess: async (_data, variables) => {
            await Promise.all([
                queryClient.invalidateQueries({
                    queryKey: budgetQueryKeys.list({ month: variables.month }),
                }),
                queryClient.invalidateQueries({ queryKey: budgetQueryKeys.detail(variables.id) }),
                queryClient.invalidateQueries({ queryKey: dashboardQueryKeys.lists() }),
            ])
        },
    })
}
