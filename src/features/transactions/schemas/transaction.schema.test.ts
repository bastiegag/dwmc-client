import { describe, expect, it } from 'vitest'

import { transactionFormSchema } from './transaction.schema'

const validExpense = {
    type: 'EXPENSE' as const,
    amount: 25,
    date: '2026-06-01',
    accountId: 'account-1',
    categoryId: 'category-1',
    merchant: null,
    note: null,
}

describe('transactionFormSchema', () => {
    it('requires a category for income and expense transactions', () => {
        const result = transactionFormSchema.safeParse({ ...validExpense, categoryId: null })

        expect(result.success).toBe(false)
        if (result.success) throw new Error('Expected category validation to fail')
        expect(result.error.issues).toContainEqual(
            expect.objectContaining({
                path: ['categoryId'],
                message: 'Category is required',
            }),
        )
    })

    it('requires positive amounts for ordinary transactions', () => {
        const result = transactionFormSchema.safeParse({ ...validExpense, amount: 0 })

        expect(result.success).toBe(false)
        if (result.success) throw new Error('Expected transaction validation to fail')
        expect(result.error.issues).toContainEqual(
            expect.objectContaining({
                path: ['amount'],
                message: 'Amount must be greater than 0',
            }),
        )
    })

    it('validates both transfer accounts and rejects the same account', () => {
        const missingAccounts = transactionFormSchema.safeParse({
            ...validExpense,
            type: 'TRANSFER',
            accountId: null,
            fromAccountId: null,
            toAccountId: null,
        })
        expect(missingAccounts.success).toBe(false)
        if (missingAccounts.success) throw new Error('Expected transfer validation to fail')
        expect(missingAccounts.error.issues.map((issue) => issue.message)).toEqual(
            expect.arrayContaining(['From account is required', 'To account is required']),
        )

        const sameAccount = transactionFormSchema.safeParse({
            ...validExpense,
            type: 'TRANSFER',
            accountId: null,
            fromAccountId: 'account-1',
            toAccountId: 'account-1',
        })
        expect(sameAccount.success).toBe(false)
        if (sameAccount.success) throw new Error('Expected same-account transfer to fail')
        expect(sameAccount.error.issues).toContainEqual(
            expect.objectContaining({
                path: ['toAccountId'],
                message: 'From and To accounts must be different',
            }),
        )
    })

    it('rejects a category on a transfer and overlong optional text', () => {
        const result = transactionFormSchema.safeParse({
            ...validExpense,
            type: 'TRANSFER',
            accountId: null,
            fromAccountId: 'account-1',
            toAccountId: 'account-2',
            categoryId: 'category-1',
            merchant: 'm'.repeat(121),
            note: 'n'.repeat(501),
        })

        expect(result.success).toBe(false)
        if (result.success) throw new Error('Expected transfer validation to fail')
        expect(result.error.issues.map((issue) => issue.message)).toEqual(
            expect.arrayContaining([
                'Category is not allowed for transfers',
                'Merchant must be 120 characters or fewer',
                'Note must be 500 characters or fewer',
            ]),
        )
    })

    it('rejects non-finite amounts', () => {
        expect(
            transactionFormSchema.safeParse({ ...validExpense, amount: Number.NaN }).success,
        ).toBe(false)
        expect(
            transactionFormSchema.safeParse({
                ...validExpense,
                amount: Number.POSITIVE_INFINITY,
            }).success,
        ).toBe(false)
    })

    it('accepts the backend positive monetary boundary', () => {
        expect(
            transactionFormSchema.safeParse({
                ...validExpense,
                amount: 9999999999.99,
            }).success,
        ).toBe(true)
    })

    it.each(['INCOME', 'EXPENSE', 'TRANSFER'] as const)(
        'accepts the maximum positive amount for %s transactions',
        (type) => {
            const result = transactionFormSchema.safeParse({
                ...validExpense,
                type,
                amount: '9999999999.99',
                ...(type === 'TRANSFER'
                    ? {
                          accountId: null,
                          fromAccountId: 'account-1',
                          toAccountId: 'account-2',
                          categoryId: null,
                      }
                    : {}),
            })

            expect(result.success).toBe(true)
        },
    )

    it.each([
        '10000000000',
        '-10000000000',
        '9999999999.995',
        '-9999999999.995',
        '1.234',
        '-1.234',
        'NaN',
        'Infinity',
        '-Infinity',
        `1${'0'.repeat(100)}`,
        1.005,
        Number.MAX_VALUE,
    ])('rejects unsupported monetary amount %s', (amount) => {
        expect(
            transactionFormSchema.safeParse({
                ...validExpense,
                amount,
            }).success,
        ).toBe(false)
    })

    it.each(['', null, undefined, -10])('rejects non-positive amounts %s', (amount) => {
        expect(
            transactionFormSchema.safeParse({
                ...validExpense,
                amount,
            }).success,
        ).toBe(false)
    })
})
