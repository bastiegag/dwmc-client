import type { Account } from '@/features/accounts/types/account.types'
import { calculateSavingsGoalProgress } from '@/features/accounts/utils/calculate-savings-goal-progress'

import { fromMoneyCents, toMoneyCents } from '@/shared/money'

export type AccountsSummaryValues = {
    netBalance: number
    positiveBalances: number
    negativeBalances: number
    savingsGoalProgress: number
}

export const calculateAccountsSummary = (accounts: Account[]): AccountsSummaryValues => {
    let netBalanceCents = 0n
    let positiveBalanceCents = 0n
    let negativeBalanceCents = 0n
    let eligibleBalanceCents = 0n
    let eligibleGoalCents = 0n

    for (const account of accounts) {
        const balanceCents = toMoneyCents(account.currentBalance)
        netBalanceCents += balanceCents

        if (balanceCents > 0n) positiveBalanceCents += balanceCents
        if (balanceCents < 0n) negativeBalanceCents += balanceCents
        if (typeof account.goal === 'number' && Number.isFinite(account.goal) && account.goal > 0) {
            eligibleBalanceCents += balanceCents
            eligibleGoalCents += toMoneyCents(account.goal)
        }
    }

    const savingsGoalProgress = calculateSavingsGoalProgress(
        fromMoneyCents(eligibleBalanceCents),
        fromMoneyCents(eligibleGoalCents),
    )

    return {
        netBalance: fromMoneyCents(netBalanceCents),
        positiveBalances: fromMoneyCents(positiveBalanceCents),
        negativeBalances: fromMoneyCents(negativeBalanceCents),
        savingsGoalProgress: savingsGoalProgress.percentage ?? 0,
    }
}
