import { toMoneyCents } from '@/shared/money'

export type SavingsGoalProgress = {
    percentage: number | null
    visualProgress: number
}

export const calculateSavingsGoalProgress = (
    currentBalance: number,
    goal: number | null | undefined,
): SavingsGoalProgress => {
    if (
        !Number.isFinite(currentBalance) ||
        typeof goal !== 'number' ||
        !Number.isFinite(goal) ||
        goal <= 0
    ) {
        return { percentage: null, visualProgress: 0 }
    }

    const balanceCents = toMoneyCents(currentBalance)
    const goalCents = toMoneyCents(goal)
    const percentage = (Number(balanceCents) / Number(goalCents)) * 100

    return {
        percentage,
        visualProgress: Math.min(100, Math.max(0, percentage)),
    }
}
