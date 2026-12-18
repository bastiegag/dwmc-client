import { z } from 'zod'

import { type FinanceIconName, isFinanceIconName } from '@/shared/finance-icons'
import { isSupportedMoneyAmount } from '@/shared/money'
import { isSemanticColor, type SemanticColor } from '@/shared/semantic-colors'

const currentBalanceSchema = z
    .union([z.number(), z.string(), z.null()])
    .refine(
        (value) =>
            value === null ||
            (typeof value === 'string' && value.trim() === '') ||
            isSupportedMoneyAmount(value),
        'Current balance must have at most 2 decimal places and be within the supported range',
    )
    .transform((value) => (value === null || value === '' ? 0 : Number(value)))
    .pipe(z.number().finite())
    .default(0)

const goalSchema = z
    .union([z.number(), z.string(), z.null(), z.undefined()])
    .refine(
        (value) =>
            value === null ||
            value === undefined ||
            (typeof value === 'string' && value.trim() === '') ||
            isSupportedMoneyAmount(value),
        'Goal must have at most 2 decimal places and be within the supported range',
    )
    .transform((value) =>
        value === undefined ? undefined : value === null || value === '' ? null : Number(value),
    )
    .pipe(z.number().finite().positive().nullable().optional())

export const accountFormSchema = z.object({
    name: z.string().trim().min(1, 'Account name is required').max(80),
    currentBalance: currentBalanceSchema,
    goal: goalSchema,
    color: z.custom<SemanticColor>(isSemanticColor, 'Select a supported color'),
    icon: z.custom<FinanceIconName>(isFinanceIconName, 'Select a supported icon'),
})

export type AccountFormInput = z.input<typeof accountFormSchema>
export type AccountFormValues = z.output<typeof accountFormSchema>
export type AccountFormSubmission = Omit<AccountFormValues, 'currentBalance'> & {
    currentBalance?: number
}
