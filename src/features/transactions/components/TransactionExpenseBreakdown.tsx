import { Card, FinanceIcon, Progress } from '@/components/ui'

import type { TransactionOverviewExpenseBreakdown } from '@/features/transactions/types/transaction.types'

import { formatCurrency } from '@/lib/format-currency'
import { isSemanticColor } from '@/shared/semantic-colors'

type Props = {
    items: TransactionOverviewExpenseBreakdown[]
}

const formatPercentage = (percentage: number) =>
    new Intl.NumberFormat('en-CA', { maximumFractionDigits: 1 }).format(percentage)

export const TransactionExpenseBreakdown = ({ items }: Props) => (
    <Card title="Expense breakdown" description="Category shares use the matching expense total.">
        {items.length === 0 ? (
            <p role="status" className="text-sm text-muted-foreground">
                No expenses match this month and its filters.
            </p>
        ) : (
            <ol className="space-y-5">
                {items.map((item) => {
                    const name = item.name?.trim() || 'Category unavailable'
                    const sectionColor = isSemanticColor(item.section?.color)
                        ? item.section.color
                        : undefined
                    const percentage = formatPercentage(item.percentage)

                    return (
                        <li
                            key={item.categoryId ?? 'category-unavailable'}
                            className="flex min-w-0 items-start gap-3"
                        >
                            <FinanceIcon icon={item.icon} color={sectionColor} />
                            <div className="min-w-0 flex-1 space-y-2">
                                <div className="flex min-w-0 flex-wrap items-start justify-between gap-x-3 gap-y-1">
                                    <div className="min-w-0">
                                        <p className="break-words text-sm font-medium">{name}</p>
                                        {item.section ? (
                                            <p className="break-words text-xs text-muted-foreground">
                                                {item.section.name}
                                            </p>
                                        ) : null}
                                    </div>
                                    <div className="ml-auto min-w-0 max-w-full text-right">
                                        <p className="break-all text-sm font-semibold tabular-nums">
                                            {formatCurrency(item.total)}
                                        </p>
                                        <p className="text-xs text-muted-foreground">
                                            {percentage}% of expenses
                                        </p>
                                    </div>
                                </div>
                                <Progress
                                    value={item.percentage}
                                    color={sectionColor ?? 'default'}
                                    aria-label={`${name} share of matching expenses`}
                                    aria-valuetext={`${percentage}% of matching expenses`}
                                />
                            </div>
                        </li>
                    )
                })}
            </ol>
        )}
    </Card>
)
