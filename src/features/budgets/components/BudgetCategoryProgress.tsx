import { CircularProgress, FinanceIcon } from '@/components/ui'

import type { Budget } from '@/features/budgets/types/budget.types'
import { calculateBudgetUsage } from '@/features/budgets/utils/budget-progress'

import { formatCurrency } from '@/lib/format-currency'
import { isSemanticColor } from '@/shared/semantic-colors'

type BudgetCategoryProgressProps = {
    budget: Budget
    onSelect: (budget: Budget) => void
}

const percentFormatter = new Intl.NumberFormat('en-CA', { maximumFractionDigits: 1 })

export const BudgetCategoryProgress = ({ budget, onSelect }: BudgetCategoryProgressProps) => {
    const isOverBudget = budget.isOverBudget || budget.remaining < 0
    const { percentage: usagePercent, visualProgress } = calculateBudgetUsage(
        budget.amount,
        budget.spent,
    )
    const overBudgetAmount = Math.abs(budget.remaining)
    const usageDescription =
        usagePercent === null
            ? isOverBudget
                ? `Over budget by ${formatCurrency(overBudgetAmount)}. Percentage unavailable because the planned budget is zero.`
                : 'No planned spending; percentage unavailable.'
            : `${percentFormatter.format(usagePercent)}% used${isOverBudget ? `. Over budget by ${formatCurrency(overBudgetAmount)}.` : visualProgress === 100 ? '. Budget fully used.' : ''}${usagePercent > 100 ? ' The visual ring is capped at 100%.' : ''}`
    const validSectionColor = isSemanticColor(budget.category.section.color)
        ? budget.category.section.color
        : undefined
    const ringColor = isOverBudget ? 'destructive' : (validSectionColor ?? 'primary')

    return (
        <li className="min-w-0">
            <button
                type="button"
                onClick={() => onSelect(budget)}
                className="flex min-h-36 w-full min-w-0 flex-col items-center justify-start gap-2 rounded-md px-1 py-2 text-center transition-colors hover:bg-accent/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-card motion-reduce:transition-none"
            >
                <CircularProgress
                    value={visualProgress}
                    color={ringColor}
                    indicatorClassName={isOverBudget ? 'stroke-destructive-border' : undefined}
                    size="md"
                    aria-label={`${budget.category.name} budget usage`}
                    aria-valuetext={usageDescription}
                >
                    <FinanceIcon icon={budget.category.icon} color={validSectionColor} size="md" />
                </CircularProgress>
                <span className="w-full min-w-0">
                    <span className="block break-words text-sm font-medium leading-5">
                        {budget.category.name}
                    </span>
                    <span className="mt-1 block break-all text-sm font-semibold tabular-nums">
                        {formatCurrency(budget.remaining)}
                    </span>
                    <span
                        className={`mt-0.5 block text-xs font-medium ${isOverBudget ? 'text-destructive-border' : 'text-muted-foreground'}`}
                    >
                        {isOverBudget ? 'Over budget' : 'Remaining'}
                    </span>
                </span>
            </button>
        </li>
    )
}
