import type { TransactionFormValues } from '@/features/transactions/schemas/transaction.schema'
import type {
    CreateTransactionPayload,
    UpdateTransactionPayload,
} from '@/features/transactions/types/transaction.types'

const required = (value: string | null | undefined, field: string): string => {
    if (!value) throw new Error(`${field} is required`)
    return value
}

export const toCreateTransactionPayload = (
    values: TransactionFormValues,
): CreateTransactionPayload => {
    switch (values.type) {
        case 'TRANSFER':
            return {
                type: values.type,
                amount: values.amount,
                date: values.date,
                fromAccountId: required(values.fromAccountId, 'From account'),
                toAccountId: required(values.toAccountId, 'To account'),
                note: values.note ?? undefined,
            }
        case 'INCOME':
        case 'EXPENSE':
            return {
                type: values.type,
                amount: values.amount,
                date: values.date,
                accountId: required(values.accountId, 'Account'),
                categoryId: required(values.categoryId, 'Category'),
                merchant: values.merchant ?? undefined,
                note: values.note ?? undefined,
            }
    }
}

export const toUpdateTransactionPayload = (
    values: TransactionFormValues,
): UpdateTransactionPayload => {
    const payload: UpdateTransactionPayload = {
        type: values.type,
        amount: values.amount,
        date: values.date,
        merchant: values.merchant ?? null,
        note: values.note ?? null,
    }

    if (values.type === 'TRANSFER') {
        if (values.fromAccountId) payload.fromAccountId = values.fromAccountId
        if (values.toAccountId) payload.toAccountId = values.toAccountId
        return payload
    }

    if (values.accountId) payload.accountId = values.accountId
    payload.categoryId = required(values.categoryId, 'Category')
    return payload
}
