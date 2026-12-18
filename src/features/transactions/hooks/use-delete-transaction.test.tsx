import { beforeEach, describe, expect, it, vi } from 'vitest'

import { accountQueryKeys } from '@/features/accounts'
import { budgetQueryKeys } from '@/features/budgets/hooks'
import { dashboardQueryKeys } from '@/features/dashboard'
import { useDeleteTransaction } from '@/features/transactions/hooks/use-delete-transaction'
import { transactionQueryKeys } from '@/features/transactions/hooks/use-transactions'

import { renderHookWithQuery, waitFor } from '@/test/utils/render'

describe('useDeleteTransaction', () => {
    beforeEach(() => {
        vi.stubEnv('VITE_API_URL', 'http://localhost:8787')
    })

    it('invalidates affected queries after a successful delete', async () => {
        const { result, qc } = renderHookWithQuery(() => useDeleteTransaction())
        const invalidateSpy = vi.spyOn(qc, 'invalidateQueries')

        await result.current.mutateAsync('tx-1')

        await waitFor(() => {
            expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: transactionQueryKeys.lists() })
            expect(invalidateSpy).toHaveBeenCalledWith({
                queryKey: transactionQueryKeys.overviews(),
            })
            expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: accountQueryKeys.all })
            expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: budgetQueryKeys.lists() })
            expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: dashboardQueryKeys.lists() })
        })
    })
})
