import { AlertTriangle, X } from 'lucide-react'

import {
    Button,
    Dialog,
    DialogClose,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from '@/components/ui'

import type { Budget } from '@/features/budgets/types/budget.types'
import { calculateBudgetUsage } from '@/features/budgets/utils/budget-progress'

import { formatCurrency } from '@/lib/format-currency'

type BudgetCategoryDetailsDialogProps = {
    budget: Budget
    onOpenChange: (open: boolean) => void
}

const percentFormatter = new Intl.NumberFormat('en-CA', { maximumFractionDigits: 1 })

export const BudgetCategoryDetailsDialog = ({
    budget,
    onOpenChange,
}: BudgetCategoryDetailsDialogProps) => {
    const isOverBudget = budget.isOverBudget || budget.remaining < 0
    const { percentage: usagePercent } = calculateBudgetUsage(budget.amount, budget.spent)
    const usageDescription =
        usagePercent === null
            ? 'Percentage unavailable because no positive budget limit is set.'
            : `${percentFormatter.format(usagePercent)}% used`

    return (
        <Dialog open onOpenChange={onOpenChange}>
            <DialogContent className="max-w-md">
                <DialogHeader className="flex-row items-start justify-between gap-3">
                    <div className="min-w-0">
                        <DialogTitle>{budget.category.name} budget details</DialogTitle>
                        <DialogDescription>
                            {budget.budgetSection.name} · {budget.month}
                        </DialogDescription>
                    </div>
                    <DialogClose
                        render={
                            <Button
                                type="button"
                                variant="outlined"
                                icon
                                aria-label="Close budget details"
                            />
                        }
                    >
                        <X aria-hidden="true" />
                    </DialogClose>
                </DialogHeader>

                <div className="space-y-5">
                    <dl className="grid grid-cols-2 gap-4">
                        <div className="min-w-0">
                            <dt className="text-sm text-muted-foreground">Planned</dt>
                            <dd className="mt-1 break-all font-semibold tabular-nums">
                                {formatCurrency(budget.amount)}
                            </dd>
                        </div>
                        <div className="min-w-0 text-right">
                            <dt className="text-sm text-muted-foreground">Spent</dt>
                            <dd className="mt-1 break-all font-semibold tabular-nums">
                                {formatCurrency(budget.spent)}
                            </dd>
                        </div>
                        <div className="min-w-0">
                            <dt className="text-sm text-muted-foreground">Remaining</dt>
                            <dd
                                className={`mt-1 break-all font-semibold tabular-nums ${isOverBudget ? 'text-destructive-border' : ''}`}
                            >
                                {formatCurrency(budget.remaining)}
                            </dd>
                        </div>
                        <div className="min-w-0 text-right">
                            <dt className="text-sm text-muted-foreground">Budget usage</dt>
                            <dd className="mt-1 break-words font-semibold tabular-nums">
                                {usageDescription}
                            </dd>
                        </div>
                        <div className="col-span-2 min-w-0">
                            <dt className="text-sm text-muted-foreground">Transactions</dt>
                            <dd className="mt-1 font-semibold">
                                {budget.transactionCount}{' '}
                                {budget.transactionCount === 1 ? 'transaction' : 'transactions'}
                            </dd>
                        </div>
                    </dl>

                    {isOverBudget ? (
                        <p
                            role="status"
                            className="flex items-start gap-2 text-sm font-medium text-destructive-border"
                        >
                            <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                            Over budget by {formatCurrency(Math.abs(budget.remaining))}.
                        </p>
                    ) : null}
                </div>
            </DialogContent>
        </Dialog>
    )
}
