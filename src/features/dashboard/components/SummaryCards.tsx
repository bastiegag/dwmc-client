import { QueryState } from '@/components/feedback'
import { Alert, AppLink, Card } from '@/components/ui'

import type { MonthlySummary } from '@/features/dashboard/types/summary.types'

import { SummaryCard } from './SummaryCard'

type SummaryCardsProps = {
    month: string
    currentBalance: number | null
    isBalanceLoading: boolean
    summary?: MonthlySummary
    isSummaryLoading: boolean
    isSummaryError: boolean
    isSummaryFetching: boolean
    summaryErrorMessage?: string | null
    onRetrySummary: () => void
}

export const SummaryCards = ({
    month,
    currentBalance,
    isBalanceLoading,
    summary,
    isSummaryLoading,
    isSummaryError,
    isSummaryFetching,
    summaryErrorMessage,
    onRetrySummary,
}: SummaryCardsProps) => {
    return (
        <Card className="min-w-0" title="Financial summary">
            <section aria-label="Current account balance">
                <dl>
                    <SummaryCard
                        label="Total current balance"
                        value={currentBalance}
                        isLoading={isBalanceLoading}
                        isPrimary
                    />
                </dl>
            </section>

            <section aria-labelledby="dashboard-monthly-activity" className="mt-5 space-y-3">
                <header className="flex flex-wrap items-baseline justify-between gap-2">
                    <h3 id="dashboard-monthly-activity" className="text-sm font-semibold">
                        This month
                    </h3>
                </header>

                {isSummaryError && summary ? (
                    <Alert
                        variant="warning"
                        title="Monthly activity may be out of date"
                        description={summaryErrorMessage || 'Please try refreshing this section.'}
                        action={{
                            label: 'Retry',
                            disabled: isSummaryFetching,
                            onClick: onRetrySummary,
                        }}
                        className="mb-0"
                    />
                ) : null}

                <QueryState
                    isLoading={isSummaryLoading && !summary}
                    isError={isSummaryError && !summary}
                    loadingLabel="Loading monthly activity"
                    errorTitle="Could not load monthly activity"
                    errorMessage={summaryErrorMessage}
                    fallbackErrorMessage="Please refresh and try again."
                    onRetry={onRetrySummary}
                />

                {summary ? (
                    <dl
                        aria-label="Monthly financial activity"
                        className="grid min-w-0 grid-cols-1 gap-4 sm:grid-cols-3"
                    >
                        <SummaryCard
                            label="Income this month"
                            value={summary.totals.incomeTotal}
                            tone="success"
                        />
                        <SummaryCard
                            label="Expenses this month"
                            value={summary.totals.expenseTotal}
                        />
                        <SummaryCard
                            label="Net cash flow this month"
                            value={summary.totals.netTotal}
                        />
                    </dl>
                ) : null}

                <div className="text-right">
                    <AppLink to={`/transactions?month=${month}`} className="text-sm">
                        View transaction overview
                    </AppLink>
                </div>
            </section>
        </Card>
    )
}

export default SummaryCards
