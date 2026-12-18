import { useMutation, useQueryClient } from '@tanstack/react-query'

import { deleteBudget } from '@/features/budgets/api/budgets.api'
import { dashboardQueryKeys } from '@/features/dashboard'

import { budgetQueryKeys } from './use-budgets'

export const useDeleteBudget = () => {
    const queryClient = useQueryClient()

    return useMutation({
        mutationFn: ({ id }: { id: string; month: string }) => deleteBudget(id),
        onSuccess: async (_data, variables) => {
            await Promise.all([
                queryClient.invalidateQueries({ queryKey: budgetQueryKeys.lists() }),
                queryClient.invalidateQueries({ queryKey: dashboardQueryKeys.lists() }),
            ])
            queryClient.removeQueries({
                queryKey: budgetQueryKeys.detail(variables.id),
                exact: true,
            })
        },
    })
}
