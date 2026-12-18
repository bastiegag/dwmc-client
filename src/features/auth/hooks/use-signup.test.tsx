import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { useSignup } from '@/features/auth/hooks'

import { renderHookWithQuery, waitFor } from '@/test/utils/render'

describe('useSignup', () => {
    beforeEach(() => {
        vi.clearAllMocks()
        vi.stubEnv('VITE_FEATURE_SIGNUP', 'true')
    })

    afterEach(() => {
        vi.unstubAllEnvs()
    })

    it('resolves for a new email without a success toast', async () => {
        const { result } = renderHookWithQuery(() => useSignup())
        const signupResult = await result.current.signup({
            email: 'newuser@example.com',
            password: 'Password123!',
        })
        expect(signupResult).toBeDefined()
        await waitFor(() => {
            expect(result.current.isSuccess).toBe(true)
        })
    })

    it('rejects for an existing email', async () => {
        const { result } = renderHookWithQuery(() => useSignup())
        await expect(
            result.current.signup({ email: 'existing@example.com', password: 'Password123!' }),
        ).rejects.toThrow()
    })
})
