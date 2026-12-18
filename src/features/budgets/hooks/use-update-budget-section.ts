import { useMutation, useQueryClient } from '@tanstack/react-query'

import { updateBudgetSection } from '@/features/budgets/api/budget-sections.api'
import type {
    BudgetSection,
    UpdateBudgetSectionPayload,
} from '@/features/budgets/types/budget.types'

import { budgetSectionQueryKeys } from './use-budget-sections'

export const useUpdateBudgetSection = () => {
    const queryClient = useQueryClient()

    return useMutation({
        mutationFn: ({
            id,
            input,
        }: {
            id: string
            month: string
            input: UpdateBudgetSectionPayload
        }) => updateBudgetSection(id, input),
        onSuccess: async (_data, variables) => {
            queryClient.setQueryData<BudgetSection[]>(
                budgetSectionQueryKeys.list(variables.month),
                (sections) =>
                    sections?.map((section) => (section.id === _data.id ? _data : section)),
            )
            await queryClient.invalidateQueries({
                queryKey: budgetSectionQueryKeys.list(variables.month),
            })
        },
    })
}
