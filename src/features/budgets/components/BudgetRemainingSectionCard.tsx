import { AlertTriangle } from 'lucide-react'

import { Card } from '@/components/ui'

import type { Budget } from '@/features/budgets/types/budget.types'
import type { BudgetSectionGroup } from '@/features/budgets/utils/group-budgets-by-section'

import { formatCurrency } from '@/lib/format-currency'
import { cn } from '@/lib/utils'

import { BudgetCategoryProgress } from './BudgetCategoryProgress'

type BudgetRemainingSectionCardProps = {
    section: BudgetSectionGroup
    onSelectBudget: (budget: Budget) => void
}

export const BudgetRemainingSectionCard = ({
    section,
    onSelectBudget,
}: BudgetRemainingSectionCardProps) => {
    const overBudgetCount = section.budgets.filter(
        (budget) => budget.isOverBudget || budget.remaining < 0,
    ).length
    return (
        <Card className="flex h-full min-w-0 flex-col">
            <section aria-labelledby={`remaining-budget-section-${section.sectionId}`}>
                <header className="flex min-w-0 items-start justify-between gap-3">
                    <div className="min-w-0">
                        <h2
                            id={`remaining-budget-section-${section.sectionId}`}
                            className="break-words text-base font-semibold leading-6"
                        >
                            {section.sectionName}
                        </h2>
                        {overBudgetCount > 0 ? (
                            <p className="mt-1 flex items-center gap-1 text-xs font-medium text-destructive-border">
                                <AlertTriangle className="size-3.5 shrink-0" aria-hidden="true" />
                                {overBudgetCount}{' '}
                                {overBudgetCount === 1
                                    ? 'category over budget'
                                    : 'categories over budget'}
                            </p>
                        ) : null}
                    </div>
                    <p className="flex min-w-0 max-w-[55%] shrink items-baseline justify-end gap-1 text-right">
                        <span
                            className={cn(
                                'break-all text-base font-semibold tabular-nums',
                                section.totalRemaining < 0 && 'text-destructive-border',
                            )}
                        >
                            {formatCurrency(section.totalRemaining)}
                        </span>
                        <span className="shrink-0 text-xs font-normal text-muted-foreground">
                            remaining
                        </span>
                    </p>
                </header>

                {section.budgets.length > 0 ? (
                    <ul
                        aria-label={`${section.sectionName} remaining budgets`}
                        className="mt-3 grid grid-cols-2 gap-1 min-[380px]:grid-cols-3 md:grid-cols-3 lg:grid-cols-4"
                    >
                        {section.budgets.map((budget) => (
                            <BudgetCategoryProgress
                                key={budget.id}
                                budget={budget}
                                onSelect={onSelectBudget}
                            />
                        ))}
                    </ul>
                ) : (
                    <p className="py-5 text-center text-sm text-muted-foreground">
                        No budgets in this section yet.
                    </p>
                )}
            </section>
        </Card>
    )
}
