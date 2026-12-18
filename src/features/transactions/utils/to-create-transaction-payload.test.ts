import { describe, expect, it } from 'vitest'

import type { TransactionFormValues } from '@/features/transactions/schemas/transaction.schema'
import {
    toCreateTransactionPayload,
    toUpdateTransactionPayload,
} from '@/features/transactions/utils/to-create-transaction-payload'

const values = (overrides: Partial<TransactionFormValues>): TransactionFormValues => ({
    type: 'EXPENSE',
    amount: 12.5,
    date: '2026-05-15',
    accountId: 'account-1',
    fromAccountId: null,
    toAccountId: null,
    categoryId: 'category-1',
    merchant: null,
    note: null,
    ...overrides,
})

describe('toCreateTransactionPayload', () => {
    it('rejects an unresolved category for income and expense transactions', () => {
        expect(() => toCreateTransactionPayload(values({ categoryId: null }))).toThrow(
            'Category is required',
        )
    })

    it.each([
        ['INCOME', { accountId: 'account-1', categoryId: 'category-1', merchant: 'Pay' }],
        ['EXPENSE', { accountId: 'account-1', categoryId: 'category-1', merchant: 'Store' }],
    ] as const)('maps %s fields', (type, fields) => {
        expect(toCreateTransactionPayload(values({ type, ...fields }))).toMatchObject({
            type,
            ...fields,
            amount: 12.5,
            date: '2026-05-15',
        })
    })
})

describe('toUpdateTransactionPayload', () => {
    it('omits missing historical account relations from updates', () => {
        expect(toUpdateTransactionPayload(values({ accountId: null }))).toEqual({
            type: 'EXPENSE',
            amount: 12.5,
            date: '2026-05-15',
            merchant: null,
            note: null,
            categoryId: 'category-1',
        })
    })

    it('omits missing transfer account relations from updates', () => {
        expect(
            toUpdateTransactionPayload(
                values({
                    type: 'TRANSFER',
                    accountId: null,
                    fromAccountId: null,
                    toAccountId: 'account-2',
                }),
            ),
        ).toEqual({
            type: 'TRANSFER',
            amount: 12.5,
            date: '2026-05-15',
            merchant: null,
            note: null,
            toAccountId: 'account-2',
        })
    })
})

describe('toCreateTransactionPayload transfers', () => {
    it('maps transfers without unrelated fields', () => {
        expect(
            toCreateTransactionPayload(
                values({
                    type: 'TRANSFER',
                    accountId: null,
                    fromAccountId: 'from',
                    toAccountId: 'to',
                    categoryId: 'ignored',
                    merchant: 'ignored',
                }),
            ),
        ).toEqual({
            type: 'TRANSFER',
            amount: 12.5,
            date: '2026-05-15',
            fromAccountId: 'from',
            toAccountId: 'to',
            note: undefined,
        })
    })
})
