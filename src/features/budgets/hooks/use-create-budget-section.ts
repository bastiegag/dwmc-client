import { useMutation, useQueryClient } from '@tanstack/react-query'

import { createBudgetSection } from '@/features/budgets/api/budget-sections.api'
import type {
    BudgetSection,
    CreateBudgetSectionPayload,
} from '@/features/budgets/types/budget.types'

import { budgetSectionQueryKeys } from './use-budget-sections'

export const useCreateBudgetSection = () => {
    const queryClient = useQueryClient()

    return useMutation({
        mutationFn: (input: CreateBudgetSectionPayload) => createBudgetSection(input),
        onSuccess: async (_data, input) => {
            queryClient.setQueryData<BudgetSection[]>(
                budgetSectionQueryKeys.list(input.month),
                (sections) =>
                    sections?.some((section) => section.id === _data.id)
                        ? sections
                        : [...(sections ?? []), _data],
            )
            await queryClient.invalidateQueries({
                queryKey: budgetSectionQueryKeys.list(input.month),
            })
        },
    })
}
