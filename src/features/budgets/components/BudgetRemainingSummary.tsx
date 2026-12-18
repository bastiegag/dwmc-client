import { AlertTriangle } from 'lucide-react'

import { Card, Progress } from '@/components/ui'

import { calculateBudgetSummary } from '@/features/budgets/utils/calculate-budget-summary'
import type { BudgetSectionGroup } from '@/features/budgets/utils/group-budgets-by-section'

import { formatCurrency } from '@/lib/format-currency'
import { toMoneyCents } from '@/shared/money'

type BudgetRemainingSummaryProps = {
    sections: BudgetSectionGroup[]
}

const percentageFormatter = new Intl.NumberFormat('en-CA', {
    maximumFractionDigits: 1,
})

export const BudgetRemainingSummary = ({ sections }: BudgetRemainingSummaryProps) => {
    const {
        totalPlanned,
        totalSpent,
        totalRemaining,
        usagePercent,
        visualProgress,
        overBudgetCount,
        isOverallOverBudget,
    } = calculateBudgetSummary(sections.flatMap((section) => section.budgets))
    const spentCents = toMoneyCents(totalSpent)
    const hasOverBudget = overBudgetCount > 0 || totalRemaining < 0
    const progressDescription =
        usagePercent === null
            ? spentCents > 0n
                ? `Percentage unavailable because total planned spending is zero. ${formatCurrency(totalSpent)} spent.`
                : 'No planned spending.'
            : `${percentageFormatter.format(usagePercent)}% used. ${usagePercent > 100 ? 'The visual progress is capped at 100%.' : ''}`

    return (
        <Card className="min-w-0">
            <section aria-labelledby="budget-remaining-summary-title" className="space-y-4">
                <header className="flex min-w-0 flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                        <h2 id="budget-remaining-summary-title" className="text-base font-semibold">
                            Budget remaining
                        </h2>
                        <p className="mt-1 max-w-prose text-sm text-muted-foreground">
                            This is the amount left in your spending budgets, not money available in
                            your accounts.
                        </p>
                    </div>
                    {hasOverBudget ? (
                        <p
                            role="status"
                            className="flex items-center gap-1.5 text-sm font-medium text-destructive-border"
                        >
                            <AlertTriangle className="size-4 shrink-0" aria-hidden="true" />
                            {overBudgetCount > 0
                                ? `${overBudgetCount} ${overBudgetCount === 1 ? 'category is' : 'categories are'} over budget`
                                : 'Over budget'}
                        </p>
                    ) : null}
                </header>

                <div className="grid min-w-0 grid-cols-2 gap-4 sm:grid-cols-3">
                    <div className="col-span-2 min-w-0 sm:col-span-1">
                        <p className="text-sm text-muted-foreground">Total remaining</p>
                        <p
                            className={`mt-1 break-all text-2xl font-semibold tabular-nums ${totalRemaining < 0 ? 'text-destructive-border' : ''}`}
                        >
                            {formatCurrency(totalRemaining)}
                        </p>
                    </div>
                    <div className="min-w-0">
                        <p className="text-sm text-muted-foreground">Total planned</p>
                        <p className="mt-1 break-all text-lg font-semibold tabular-nums">
                            {formatCurrency(totalPlanned)}
                        </p>
                    </div>
                    <div className="min-w-0 text-right sm:text-left">
                        <p className="text-sm text-muted-foreground">Total spent</p>
                        <p className="mt-1 break-all text-lg font-semibold tabular-nums">
                            {formatCurrency(totalSpent)}
                        </p>
                    </div>
                </div>

                <div className="space-y-2">
                    <div className="flex items-center justify-between gap-3 text-sm">
                        <span className="font-medium">Overall budget usage</span>
                        <span className="tabular-nums">
                            {usagePercent === null
                                ? 'Percentage unavailable'
                                : `${percentageFormatter.format(usagePercent)}%`}
                        </span>
                    </div>
                    <Progress
                        value={visualProgress}
                        indicatorClassName={isOverallOverBudget ? 'bg-destructive' : 'bg-primary'}
                        aria-label="Overall budget usage"
                        aria-valuetext={progressDescription}
                    />
                </div>
            </section>
        </Card>
    )
}
