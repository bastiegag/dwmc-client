import { toMoneyCents } from '@/shared/money'

export type BudgetUsage = {
    percentage: number | null
    visualProgress: number
}

export const calculateBudgetUsage = (planned: number, spent: number): BudgetUsage => {
    if (!Number.isFinite(planned) || !Number.isFinite(spent)) {
        return { percentage: null, visualProgress: 0 }
    }

    const plannedCents = toMoneyCents(planned)
    const spentCents = toMoneyCents(spent)

    if (plannedCents <= 0n) {
        return {
            percentage: null,
            visualProgress: spentCents > 0n ? 100 : 0,
        }
    }

    const percentage = (Number(spentCents) / Number(plannedCents)) * 100

    return {
        percentage,
        visualProgress: Math.min(100, Math.max(0, percentage)),
    }
}
