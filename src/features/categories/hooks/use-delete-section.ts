import { useMutation, useQueryClient } from '@tanstack/react-query'

import { budgetQueryKeys } from '@/features/budgets/hooks'
import { deleteSection } from '@/features/categories/api'
import { dashboardQueryKeys } from '@/features/dashboard'
import { transactionQueryKeys } from '@/features/transactions/queries'

import { categoryQueryKeys, sectionQueryKeys } from './use-sections'

export const useDeleteSection = () => {
    const queryClient = useQueryClient()

    return useMutation({
        mutationFn: (id: string) => deleteSection(id),
        onSuccess: async (_data, id) => {
            await Promise.all([
                queryClient.invalidateQueries({ queryKey: categoryQueryKeys.lists() }),
                queryClient.invalidateQueries({ queryKey: sectionQueryKeys.all }),
                queryClient.invalidateQueries({ queryKey: transactionQueryKeys.all }),
                queryClient.invalidateQueries({ queryKey: budgetQueryKeys.all }),
                queryClient.invalidateQueries({ queryKey: dashboardQueryKeys.lists() }),
            ])
            queryClient.removeQueries({ queryKey: sectionQueryKeys.detail(id), exact: true })
        },
    })
}
