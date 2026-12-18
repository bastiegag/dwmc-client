import { describe, expect, it } from 'vitest'

import { transactionQueryKeys } from './use-transactions'

describe('transaction query keys', () => {
    it('normalizes overview filters and separates overview data from history', () => {
        const normalized = transactionQueryKeys.overview({
            month: '2026-12',
            type: 'EXPENSE',
            accountId: ' account-1 ',
            search: ' market ',
        })
        const equivalent = transactionQueryKeys.overview({
            month: '2026-12',
            type: 'EXPENSE',
            accountId: 'account-1',
            search: 'market',
        })

        expect(normalized).toEqual(equivalent)
        expect(transactionQueryKeys.overview({ month: '2026-11', search: 'market' })).not.toEqual(
            normalized,
        )
        expect(transactionQueryKeys.list({ month: '2026-12', page: 1 })).not.toEqual(normalized)
    })
})
