import { beforeEach, describe, expect, it, vi } from 'vitest'

import { apiClient } from '@/lib/api-client'
import { createAccount as createAccountFixture } from '@/test/fixtures/domain'

import {
    createAccount,
    deleteAccount,
    getAccount,
    getAccounts,
    updateAccount,
} from './accounts.api'

vi.mock('@/lib/api-client', () => ({
    apiClient: vi.fn(),
}))

describe('accounts API', () => {
    beforeEach(() => {
        vi.mocked(apiClient).mockReset()
    })

    it('lists accounts without obsolete filters', async () => {
        vi.mocked(apiClient).mockResolvedValue({ data: [] })

        await expect(getAccounts()).resolves.toEqual([])

        expect(apiClient).toHaveBeenCalledWith('/accounts')
    })

    it('unwraps account responses and sends CRUD requests', async () => {
        const account = createAccountFixture()
        vi.mocked(apiClient)
            .mockResolvedValueOnce({ data: account })
            .mockResolvedValueOnce({ data: account })
            .mockResolvedValueOnce({ data: account })
            .mockResolvedValueOnce({ data: account })
            .mockResolvedValueOnce({ data: account })

        await expect(getAccount(account.id)).resolves.toEqual(account)
        await expect(
            createAccount({
                name: 'Savings',
                currentBalance: -125.5,
                goal: null,
                color: 'primary',
                icon: 'wallet',
            }),
        ).resolves.toEqual(account)
        await expect(updateAccount(account.id, { name: 'Updated' })).resolves.toEqual(account)
        await expect(deleteAccount(account.id)).resolves.toBeUndefined()

        expect(apiClient).toHaveBeenNthCalledWith(
            2,
            '/accounts',
            expect.objectContaining({
                method: 'POST',
                body: expect.objectContaining({ currentBalance: -125.5 }),
            }),
        )
        expect(apiClient).toHaveBeenNthCalledWith(3, `/accounts/${account.id}`, {
            method: 'PATCH',
            body: { name: 'Updated' },
        })
        expect(apiClient).toHaveBeenNthCalledWith(4, `/accounts/${account.id}`, {
            method: 'DELETE',
        })
    })
})
