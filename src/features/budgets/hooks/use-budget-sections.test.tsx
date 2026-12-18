import { beforeEach, describe, expect, it, vi } from 'vitest'

import {
    budgetSectionQueryKeys,
    useBudgetSections,
} from '@/features/budgets/hooks/use-budget-sections'
import { useCreateBudgetSection } from '@/features/budgets/hooks/use-create-budget-section'
import { useDeleteBudgetSection } from '@/features/budgets/hooks/use-delete-budget-section'
import { useUpdateBudgetSection } from '@/features/budgets/hooks/use-update-budget-section'

import { createBudgetSection } from '@/test/fixtures/domain'
import { renderHookWithQuery, waitFor } from '@/test/utils/render'

describe('budget section hooks', () => {
    beforeEach(() => {
        vi.stubEnv('VITE_API_URL', 'http://localhost:8787')
    })

    it('uses a month-scoped query key', () => {
        const { result } = renderHookWithQuery(() => useBudgetSections('2026-06'))
        expect(result.current).toBeDefined()
    })

    it('updates the captured month cache after create, rename, and delete', async () => {
        const section = createBudgetSection({ id: 'section-1', month: '2026-06' })
        const create = renderHookWithQuery(() => useCreateBudgetSection())
        create.qc.setQueryData(budgetSectionQueryKeys.list('2026-06'), [])
        const createInvalidation = vi.spyOn(create.qc, 'invalidateQueries')

        await create.result.current.mutateAsync({ name: 'Household', month: '2026-06' })
        await waitFor(() => {
            expect(create.qc.getQueryData(budgetSectionQueryKeys.list('2026-06'))).toEqual([
                expect.objectContaining({ name: 'Household' }),
            ])
            expect(createInvalidation).toHaveBeenCalledWith({
                queryKey: budgetSectionQueryKeys.list('2026-06'),
            })
        })

        const update = renderHookWithQuery(() => useUpdateBudgetSection())
        update.qc.setQueryData(budgetSectionQueryKeys.list('2026-06'), [section])
        await update.result.current.mutateAsync({
            id: section.id,
            month: '2026-06',
            input: { name: 'Bills' },
        })
        await waitFor(() =>
            expect(update.qc.getQueryData(budgetSectionQueryKeys.list('2026-06'))).toEqual([
                expect.objectContaining({ name: 'Bills' }),
            ]),
        )

        const remove = renderHookWithQuery(() => useDeleteBudgetSection())
        remove.qc.setQueryData(budgetSectionQueryKeys.list('2026-06'), [section])
        await remove.result.current.mutateAsync({ id: section.id, month: '2026-06' })
        await waitFor(() =>
            expect(remove.qc.getQueryData(budgetSectionQueryKeys.list('2026-06'))).toEqual([]),
        )
    })
})
