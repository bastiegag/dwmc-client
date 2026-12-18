import { beforeEach, describe, expect, it, vi } from 'vitest'

import { budgetQueryKeys } from '@/features/budgets/hooks/use-budgets'
import { useUpdateBudget } from '@/features/budgets/hooks/use-update-budget'
import { dashboardQueryKeys } from '@/features/dashboard'

import { renderHookWithQuery, waitFor } from '@/test/utils/render'

describe('useUpdateBudget', () => {
    beforeEach(() => {
        vi.stubEnv('VITE_API_URL', 'http://localhost:8787')
    })

    it('invalidates budgets, the updated budget, and dashboard after a successful update', async () => {
        const { result, qc } = renderHookWithQuery(() => useUpdateBudget())
        const invalidateSpy = vi.spyOn(qc, 'invalidateQueries')

        await result.current.mutateAsync({
            id: 'bud-1',
            month: '2026-06',
            input: { amount: 300 },
        })

        await waitFor(() => {
            expect(invalidateSpy).toHaveBeenCalledWith({
                queryKey: budgetQueryKeys.list({ month: '2026-06' }),
            })
            expect(invalidateSpy).toHaveBeenCalledWith({
                queryKey: budgetQueryKeys.detail('bud-1'),
            })
            expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: dashboardQueryKeys.lists() })
        })
    })
})
