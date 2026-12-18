import { beforeEach, describe, expect, it, vi } from 'vitest'

import { accountQueryKeys } from '@/features/accounts/hooks/use-accounts'
import { useCreateAccount } from '@/features/accounts/hooks/use-create-account'

import { renderHookWithQuery, waitFor } from '@/test/utils/render'

describe('useCreateAccount', () => {
    beforeEach(() => {
        vi.stubEnv('VITE_API_URL', 'http://localhost:8787')
    })

    it('invalidates account queries after a successful create', async () => {
        const { result, qc } = renderHookWithQuery(() => useCreateAccount())
        const invalidateSpy = vi.spyOn(qc, 'invalidateQueries')

        await result.current.mutateAsync({
            name: 'Cash',
            color: 'secondary',
            icon: 'wallet',
        })

        await waitFor(() => {
            expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: accountQueryKeys.all })
        })
    })
})
