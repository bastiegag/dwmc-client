import { z } from 'zod'

import type { TransactionType } from '@/features/transactions/types/transaction.types'

import { formatLocalDate, isValidDateOnly } from '@/shared/date'
import { isSupportedMoneyAmount } from '@/shared/money'

const baseSchema = z.object({
    type: z.enum(['INCOME', 'EXPENSE', 'TRANSFER'] as const),
    amount: z
        .union([z.number(), z.string(), z.null(), z.undefined()])
        .refine(
            (value) =>
                value === null ||
                value === undefined ||
                (typeof value === 'string' && value.trim() === '') ||
                isSupportedMoneyAmount(value),
            'Amount must have at most 2 decimal places and be within the supported range',
        )
        .transform((value) => {
            if (value === '' || value === null || value === undefined) return 0
            return typeof value === 'string' ? Number(value) : value
        })
        .pipe(z.number().finite('Amount must be a finite number')),
    date: z.string().refine(isValidDateOnly, 'Date must be a valid calendar date'),
    accountId: z.string().nullable().optional(),
    fromAccountId: z.string().nullable().optional(),
    toAccountId: z.string().nullable().optional(),
    categoryId: z.string().nullable().optional(),
    merchant: z.string().nullable().optional(),
    note: z.string().nullable().optional(),
})

export type TransactionAccountField = 'accountId' | 'fromAccountId' | 'toAccountId'

export const createTransactionFormSchema = (
    allowMissingAccountFields: readonly TransactionAccountField[] = [],
    initialType?: TransactionType,
) =>
    baseSchema.superRefine((data, ctx) => {
        const type = data.type as TransactionType
        const accountIsRequired = (
            field: TransactionAccountField,
            value: string | null | undefined,
        ) => {
            const missingFieldIsAllowed =
                (!initialType || data.type === initialType) &&
                allowMissingAccountFields.includes(field)
            if (value || missingFieldIsAllowed) return
            ctx.addIssue({
                code: z.ZodIssueCode.custom,
                message:
                    field === 'fromAccountId'
                        ? 'From account is required'
                        : field === 'toAccountId'
                          ? 'To account is required'
                          : 'Account is required',
                path: [field],
            })
        }

        if (typeof data.amount !== 'number' || !(data.amount > 0)) {
            ctx.addIssue({
                code: z.ZodIssueCode.custom,
                message: 'Amount must be greater than 0',
                path: ['amount'],
            })
        }

        if (type === 'TRANSFER') {
            accountIsRequired('fromAccountId', data.fromAccountId)
            accountIsRequired('toAccountId', data.toAccountId)
            if (data.fromAccountId && data.toAccountId && data.fromAccountId === data.toAccountId) {
                ctx.addIssue({
                    code: z.ZodIssueCode.custom,
                    message: 'From and To accounts must be different',
                    path: ['toAccountId'],
                })
            }
            if (data.categoryId) {
                ctx.addIssue({
                    code: z.ZodIssueCode.custom,
                    message: 'Category is not allowed for transfers',
                    path: ['categoryId'],
                })
            }
        } else {
            accountIsRequired('accountId', data.accountId)
            if (!data.categoryId) {
                ctx.addIssue({
                    code: z.ZodIssueCode.custom,
                    message: 'Category is required',
                    path: ['categoryId'],
                })
            }
        }

        if (typeof data.merchant === 'string' && data.merchant.trim().length > 120) {
            ctx.addIssue({
                code: z.ZodIssueCode.custom,
                message: 'Merchant must be 120 characters or fewer',
                path: ['merchant'],
            })
        }
        if (typeof data.note === 'string' && data.note.trim().length > 500) {
            ctx.addIssue({
                code: z.ZodIssueCode.custom,
                message: 'Note must be 500 characters or fewer',
                path: ['note'],
            })
        }
    })

export const transactionFormSchema = createTransactionFormSchema()

export type TransactionFormInput = z.input<typeof transactionFormSchema>
export type TransactionFormValues = z.output<typeof transactionFormSchema>

export const defaultTransactionFormValues: TransactionFormInput = {
    type: 'EXPENSE',
    amount: 0,
    date: formatLocalDate(),
    accountId: null,
    fromAccountId: null,
    toAccountId: null,
    categoryId: null,
    merchant: null,
    note: null,
}

export default transactionFormSchema
