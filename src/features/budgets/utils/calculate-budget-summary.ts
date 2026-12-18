import type { Budget } from '@/features/budgets/types/budget.types'
import { calculateBudgetUsage } from '@/features/budgets/utils/budget-progress'

import { fromMoneyCents, toMoneyCents } from '@/shared/money'

export type BudgetSummary = {
    totalPlanned: number
    totalSpent: number
    totalRemaining: number
    usagePercent: number | null
    visualProgress: number
    overBudgetCount: number
    isOverallOverBudget: boolean
}

const sumMoney = (values: number[]) =>
    fromMoneyCents(values.reduce((total, value) => total + toMoneyCents(value), 0n))

export const calculateBudgetSummary = (budgets: Budget[]): BudgetSummary => {
    const totalPlanned = sumMoney(budgets.map(({ amount }) => amount))
    const totalSpent = sumMoney(budgets.map(({ spent }) => spent))
    const totalRemaining = sumMoney(budgets.map(({ remaining }) => remaining))
    const { percentage: usagePercent, visualProgress } = calculateBudgetUsage(
        totalPlanned,
        totalSpent,
    )

    return {
        totalPlanned,
        totalSpent,
        totalRemaining,
        usagePercent,
        visualProgress,
        overBudgetCount: budgets.filter((budget) => budget.isOverBudget || budget.remaining < 0)
            .length,
        isOverallOverBudget: toMoneyCents(totalRemaining) < 0n,
    }
}
