import { Wallet } from 'lucide-react'

import { QueryState } from '@/components/feedback'
import { Alert, AppLink, Badge, Card, EmptyState, FinanceIcon } from '@/components/ui'

import type { Account } from '@/features/accounts'

import { formatCurrency } from '@/lib/format-currency'

type DashboardAccountsCardProps = {
    accounts?: Account[]
    isLoading: boolean
    isError: boolean
    isFetching: boolean
    errorMessage?: string | null
    onRetry: () => void
}

export const DashboardAccountsCard = ({
    accounts,
    isLoading,
    isError,
    isFetching,
    errorMessage,
    onRetry,
}: DashboardAccountsCardProps) => {
    const hasData = accounts !== undefined

    return (
        <Card className="min-w-0" title="Accounts">
            {isError && hasData ? (
                <Alert
                    variant="warning"
                    title="Account data may be out of date"
                    description={errorMessage || 'Please try refreshing this section.'}
                    action={{
                        label: 'Retry account balances',
                        disabled: isFetching,
                        onClick: onRetry,
                    }}
                />
            ) : null}

            <QueryState
                isLoading={isLoading && !hasData}
                isError={isError && !hasData}
                loadingLabel="Loading account balances"
                errorTitle="Could not load accounts"
                errorMessage={errorMessage}
                fallbackErrorMessage="Please refresh and try again."
                onRetry={onRetry}
                retryLabel="Retry account balances"
            />

            {hasData && accounts.length === 0 ? (
                <EmptyState
                    icon={Wallet}
                    title="No accounts yet"
                    description="Create an account to see your current balance overview."
                    action={<AppLink to="/accounts">View accounts</AppLink>}
                    className="py-8"
                />
            ) : null}

            {hasData && accounts.length > 0 ? (
                <ul aria-label="Current account balances" className="space-y-2">
                    {accounts.map((account) => (
                        <li key={account.id} className="flex min-w-0 items-center gap-3">
                            <FinanceIcon
                                icon={account.icon}
                                color={account.color}
                                shape="rounded"
                            />
                            <div className="flex min-w-0 flex-1 flex-wrap items-center gap-x-2 gap-y-1">
                                <span className="min-w-0 break-words text-sm font-medium">
                                    {account.name}
                                </span>
                                {account.isSystem ? <Badge variant="outline">Default</Badge> : null}
                            </div>
                            <p
                                aria-label={`Current balance for ${account.name}: ${formatCurrency(account.currentBalance)}`}
                                className={`shrink-0 break-all text-right text-sm font-semibold tabular-nums ${account.currentBalance < 0 ? 'text-destructive-border' : ''}`}
                            >
                                {formatCurrency(account.currentBalance)}
                            </p>
                        </li>
                    ))}
                </ul>
            ) : null}

            <div className="mt-4 text-right">
                <AppLink to="/accounts" className="text-sm">
                    View accounts
                </AppLink>
            </div>
        </Card>
    )
}
