import { PiggyBank } from 'lucide-react'

import { AppLink, Badge, Card, EmptyState, FinanceIcon, Progress } from '@/components/ui'

import { type Account, calculateSavingsGoalProgress } from '@/features/accounts'

import { formatCurrency } from '@/lib/format-currency'
import { isSemanticColor } from '@/shared/semantic-colors'

type DashboardSavingsGoalsCardProps = {
    accounts?: Account[]
    isLoading: boolean
    isError: boolean
}

const percentageFormatter = new Intl.NumberFormat('en-CA', { maximumFractionDigits: 1 })

export const DashboardSavingsGoalsCard = ({
    accounts,
    isLoading,
    isError,
}: DashboardSavingsGoalsCardProps) => {
    if (!accounts) {
        return (
            <Card className="min-w-0" title="Savings goals">
                {isLoading ? (
                    <p role="status" className="py-6 text-sm text-muted-foreground">
                        Savings goals will appear when account balances load.
                    </p>
                ) : isError ? (
                    <p role="status" className="py-6 text-sm text-muted-foreground">
                        Savings goals are unavailable until account data can be loaded.
                    </p>
                ) : null}
                <div className="mt-4 text-right">
                    <AppLink to="/accounts" className="text-sm">
                        View accounts
                    </AppLink>
                </div>
            </Card>
        )
    }

    const savingsGoals = accounts.flatMap((account) => {
        const goal = account.goal
        if (typeof goal !== 'number' || !Number.isFinite(goal) || goal <= 0) return []

        return [
            {
                account,
                goal,
                progress: calculateSavingsGoalProgress(account.currentBalance, goal),
            },
        ]
    })

    return (
        <Card className="min-w-0" title="Savings goals">
            <p className="sr-only">Progress is based on current account balances.</p>
            {savingsGoals.length === 0 ? (
                <EmptyState
                    icon={PiggyBank}
                    title="No savings goals configured"
                    description="Set a positive savings goal on an account to track progress here."
                    action={<AppLink to="/accounts">Configure goals in Accounts</AppLink>}
                    className="py-8"
                />
            ) : (
                <ul aria-label="Savings goal progress" className="space-y-3">
                    {savingsGoals.map(({ account, goal, progress }) => {
                        const percentage = progress.percentage
                        const status =
                            percentage === null
                                ? 'Progress unavailable'
                                : percentage > 100
                                  ? 'Goal exceeded'
                                  : percentage === 100
                                    ? 'Goal complete'
                                    : 'In progress'
                        const color = isSemanticColor(account.color) ? account.color : 'primary'
                        const progressText =
                            percentage === null
                                ? 'Progress unavailable.'
                                : `${percentageFormatter.format(percentage)}% of savings goal. ${percentage > 100 ? 'Goal exceeded. Visual progress is capped at 100%.' : percentage === 100 ? 'Goal complete.' : ''}`

                        return (
                            <li key={account.id} className="flex min-w-0 items-start gap-3">
                                <FinanceIcon
                                    icon={account.icon}
                                    color={account.color}
                                    shape="rounded"
                                    size="md"
                                />
                                <div className="min-w-0 flex-1 space-y-3">
                                    <div className="flex min-w-0 flex-wrap items-center justify-between gap-2">
                                        <p className="min-w-0 break-words text-sm font-medium">
                                            {account.name}
                                        </p>
                                        <Badge
                                            variant={
                                                percentage !== null && percentage >= 100
                                                    ? 'success'
                                                    : 'outline'
                                            }
                                        >
                                            {status}
                                        </Badge>
                                    </div>
                                    <div className="flex min-w-0 flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                                        <dl
                                            aria-label={`${account.name} savings goal amounts`}
                                            className="flex min-w-0 flex-wrap items-baseline gap-x-2 text-sm"
                                        >
                                            <dt className="sr-only">Current balance</dt>
                                            <dd
                                                className={`break-all font-medium tabular-nums ${account.currentBalance < 0 ? 'text-destructive-border' : ''}`}
                                            >
                                                {formatCurrency(account.currentBalance)}
                                            </dd>
                                            <span
                                                aria-hidden="true"
                                                className="text-muted-foreground"
                                            >
                                                /
                                            </span>
                                            <dt className="sr-only">Goal amount</dt>
                                            <dd className="break-all font-medium tabular-nums">
                                                {formatCurrency(goal)}
                                            </dd>
                                        </dl>
                                        <p className="shrink-0 text-sm font-semibold tabular-nums">
                                            {percentage === null
                                                ? 'Progress unavailable'
                                                : `${percentageFormatter.format(percentage)}%`}
                                        </p>
                                    </div>
                                    <Progress
                                        value={progress.visualProgress}
                                        color={color}
                                        aria-label={`Savings goal progress for ${account.name}`}
                                        aria-valuetext={progressText}
                                    />
                                </div>
                            </li>
                        )
                    })}
                </ul>
            )}

            <div className="mt-4 text-right">
                <AppLink to="/accounts" className="text-sm">
                    View accounts
                </AppLink>
            </div>
        </Card>
    )
}
