import { useMutation, useQueryClient } from '@tanstack/react-query'

import { deleteBudgetSection } from '@/features/budgets/api/budget-sections.api'
import type { BudgetSection } from '@/features/budgets/types/budget.types'

import { budgetSectionQueryKeys } from './use-budget-sections'

export const useDeleteBudgetSection = () => {
    const queryClient = useQueryClient()

    return useMutation({
        mutationFn: ({ id }: { id: string; month: string }) => deleteBudgetSection(id),
        onSuccess: async (_data, variables) => {
            queryClient.setQueryData<BudgetSection[]>(
                budgetSectionQueryKeys.list(variables.month),
                (sections) => sections?.filter((section) => section.id !== variables.id),
            )
            await queryClient.invalidateQueries({
                queryKey: budgetSectionQueryKeys.list(variables.month),
            })
        },
    })
}
