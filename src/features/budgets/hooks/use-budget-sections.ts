import { useQuery } from '@tanstack/react-query'

import { getBudgetSections } from '@/features/budgets/api/budget-sections.api'

export const budgetSectionQueryKeys = {
    all: ['budget-sections'] as const,
    lists: () => [...budgetSectionQueryKeys.all, 'list'] as const,
    list: (month: string) => [...budgetSectionQueryKeys.lists(), month] as const,
}

export const useBudgetSections = (month: string, enabled = true) =>
    useQuery({
        queryKey: budgetSectionQueryKeys.list(month),
        queryFn: () => getBudgetSections(month),
        enabled: Boolean(month) && enabled,
    })
