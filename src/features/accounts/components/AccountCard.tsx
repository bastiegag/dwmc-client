import { Badge, Card, FinanceIcon, Progress } from '@/components/ui'

import type { Account } from '@/features/accounts/types/account.types'
import { calculateSavingsGoalProgress } from '@/features/accounts/utils/calculate-savings-goal-progress'

import { formatCurrency } from '@/lib/format-currency'

type AccountCardProps = {
    account: Account
    onEdit: (account: Account) => void
}

export const AccountCard = ({ account, onEdit }: AccountCardProps) => {
    const { currentBalance, goal } = account
    const savingsGoalProgress = calculateSavingsGoalProgress(currentBalance, goal)
    const savingsGoal = typeof goal === 'number' && Number.isFinite(goal) && goal > 0 ? goal : null
    const progressText =
        savingsGoalProgress.percentage === null
            ? 'Progress unavailable'
            : `${new Intl.NumberFormat('en-CA', { maximumFractionDigits: 2 }).format(savingsGoalProgress.percentage)}% complete`

    return (
        <Card className="relative overflow-hidden transition-colors hover:bg-accent/50 motion-reduce:transition-none">
            <div className="relative space-y-5 p-1">
                <div className="flex items-start justify-between gap-4">
                    <div className="min-w-0">
                        <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
                            <h2 className="min-w-0 break-words text-xs font-medium uppercase tracking-[0.14em] text-muted-foreground">
                                {account.name}
                            </h2>
                            {account.isSystem ? <Badge variant="outline">Default</Badge> : null}
                        </div>
                        <p className="mt-2 break-words text-3xl font-semibold leading-tight tabular-nums tracking-tight">
                            {formatCurrency(currentBalance)}
                        </p>
                    </div>
                    <FinanceIcon icon={account.icon} color={account.color} shape="rounded" />
                </div>

                {savingsGoal !== null ? (
                    <div className="space-y-2 border-t border-border/60 pt-4">
                        <div className="flex items-baseline justify-between gap-3 text-sm">
                            <span className="text-muted-foreground">Savings goal</span>
                            <span className="font-medium tabular-nums">
                                {formatCurrency(savingsGoal)}
                            </span>
                        </div>
                        <Progress
                            value={savingsGoalProgress.visualProgress}
                            color={account.color}
                            aria-label={`Progress toward savings goal for ${account.name}`}
                            aria-valuetext={progressText}
                        />
                    </div>
                ) : null}
            </div>

            <button
                type="button"
                className="absolute inset-0 z-10 rounded-xl focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                aria-label={`Edit ${account.name}`}
                onClick={() => onEdit(account)}
            />
        </Card>
    )
}

export default AccountCard
