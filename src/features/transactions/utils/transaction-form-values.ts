import type { TransactionFormValues } from '@/features/transactions/schemas/transaction.schema'
import type { Transaction } from '@/features/transactions/types/transaction.types'

export const createTransactionFormValues = (date: string): TransactionFormValues => ({
    type: 'EXPENSE',
    amount: 0,
    date,
    accountId: null,
    fromAccountId: null,
    toAccountId: null,
    categoryId: null,
    merchant: null,
    note: null,
})

export const toTransactionFormValues = (transaction: Transaction): TransactionFormValues => ({
    type: transaction.type,
    amount: transaction.amount,
    date: transaction.date.slice(0, 10),
    accountId: transaction.accountId ?? null,
    fromAccountId: transaction.fromAccountId ?? null,
    toAccountId: transaction.toAccountId ?? null,
    categoryId: transaction.categoryId ?? null,
    merchant: transaction.merchant ?? null,
    note: transaction.note ?? null,
})
