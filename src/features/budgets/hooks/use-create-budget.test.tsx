import { beforeEach, describe, expect, it, vi } from 'vitest'

import { budgetQueryKeys } from '@/features/budgets/hooks/use-budgets'
import { useCreateBudget } from '@/features/budgets/hooks/use-create-budget'
import { dashboardQueryKeys } from '@/features/dashboard'

import { renderHookWithQuery, waitFor } from '@/test/utils/render'

describe('useCreateBudget', () => {
    beforeEach(() => {
        vi.stubEnv('VITE_API_URL', 'http://localhost:8787')
    })

    it('invalidates budgets and dashboard after a successful create', async () => {
        const { result, qc } = renderHookWithQuery(() => useCreateBudget())
        const invalidateSpy = vi.spyOn(qc, 'invalidateQueries')

        await result.current.mutateAsync({
            categoryId: 'cat-1',
            budgetSectionId: 'budget-section-1',
            month: '2026-06',
            amount: 250,
        })

        await waitFor(() => {
            expect(invalidateSpy).toHaveBeenCalledWith({
                queryKey: budgetQueryKeys.list({ month: '2026-06' }),
            })
            expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: dashboardQueryKeys.lists() })
        })
    })
})
