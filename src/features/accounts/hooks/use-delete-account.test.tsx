import { beforeEach, describe, expect, it, vi } from 'vitest'

import { accountQueryKeys } from '@/features/accounts/hooks/use-accounts'
import { useDeleteAccount } from '@/features/accounts/hooks/use-delete-account'
import { dashboardQueryKeys } from '@/features/dashboard'
import { transactionQueryKeys } from '@/features/transactions'

import { renderHookWithQuery, waitFor } from '@/test/utils/render'

describe('useDeleteAccount', () => {
    beforeEach(() => {
        vi.stubEnv('VITE_API_URL', 'http://localhost:8787')
    })

    it('invalidates account-dependent lists and removes the deleted detail cache', async () => {
        const { result, qc } = renderHookWithQuery(() => useDeleteAccount())
        const invalidateSpy = vi.spyOn(qc, 'invalidateQueries')
        const removeSpy = vi.spyOn(qc, 'removeQueries')

        await result.current.mutateAsync('a1')

        await waitFor(() => {
            expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: accountQueryKeys.lists() })
            expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: transactionQueryKeys.all })
            expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: dashboardQueryKeys.lists() })
            expect(removeSpy).toHaveBeenCalledWith({
                queryKey: accountQueryKeys.detail('a1'),
                exact: true,
            })
        })
    })
})
