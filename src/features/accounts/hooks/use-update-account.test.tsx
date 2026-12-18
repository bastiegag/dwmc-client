import { beforeEach, describe, expect, it, vi } from 'vitest'

import { accountQueryKeys } from '@/features/accounts/hooks/use-accounts'
import { useUpdateAccount } from '@/features/accounts/hooks/use-update-account'
import { dashboardQueryKeys } from '@/features/dashboard'
import { transactionQueryKeys } from '@/features/transactions'

import { renderHookWithQuery, waitFor } from '@/test/utils/render'

describe('useUpdateAccount', () => {
    beforeEach(() => {
        vi.stubEnv('VITE_API_URL', 'http://localhost:8787')
    })

    it('invalidates account, Dashboard, and transaction queries after a successful update', async () => {
        const { result, qc } = renderHookWithQuery(() => useUpdateAccount())
        const invalidateSpy = vi.spyOn(qc, 'invalidateQueries')

        await result.current.mutateAsync({
            id: 'a1',
            input: {
                name: 'Updated Checking',
            },
        })

        await waitFor(() => {
            expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: accountQueryKeys.all })
            expect(invalidateSpy).toHaveBeenCalledWith({
                queryKey: dashboardQueryKeys.lists(),
            })
            expect(invalidateSpy).toHaveBeenCalledWith({
                queryKey: transactionQueryKeys.all,
            })
        })
    })
})
