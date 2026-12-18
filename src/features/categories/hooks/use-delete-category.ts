import { useMutation, useQueryClient } from '@tanstack/react-query'

import { budgetQueryKeys } from '@/features/budgets/hooks'
import { deleteCategory } from '@/features/categories/api'
import { dashboardQueryKeys } from '@/features/dashboard'
import { transactionQueryKeys } from '@/features/transactions/queries'

import { categoryQueryKeys, sectionQueryKeys } from './use-sections'

export const useDeleteCategory = () => {
    const queryClient = useQueryClient()

    return useMutation({
        mutationFn: (id: string) => deleteCategory(id),
        onSuccess: async (_data, id) => {
            await Promise.all([
                queryClient.invalidateQueries({ queryKey: categoryQueryKeys.lists() }),
                queryClient.invalidateQueries({ queryKey: sectionQueryKeys.all }),
                queryClient.invalidateQueries({ queryKey: transactionQueryKeys.all }),
                queryClient.invalidateQueries({ queryKey: budgetQueryKeys.all }),
                queryClient.invalidateQueries({ queryKey: dashboardQueryKeys.lists() }),
            ])
            queryClient.removeQueries({ queryKey: categoryQueryKeys.detail(id), exact: true })
        },
    })
}
