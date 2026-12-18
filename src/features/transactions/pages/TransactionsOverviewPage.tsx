import { useCallback, useEffect, useMemo } from 'react'
import { Link } from 'react-router-dom'

import { Activity } from 'lucide-react'

import { QueryState } from '@/components/feedback'
import { Alert, EmptyState } from '@/components/ui'

import { TransactionActivityCounts } from '@/features/transactions/components/TransactionActivityCounts'
import { TransactionCashFlowChart } from '@/features/transactions/components/TransactionCashFlowChart'
import { TransactionExpenseBreakdown } from '@/features/transactions/components/TransactionExpenseBreakdown'
import { TransactionOverviewTotals } from '@/features/transactions/components/TransactionOverviewTotals'
import { useTransactionOverview } from '@/features/transactions/hooks'
import { useTransactionsLayoutContext } from '@/features/transactions/layouts/transactions-layout-context'
import {
    getActiveTransactionFilterCount,
    toTransactionOverviewRequestParams,
} from '@/features/transactions/utils/transaction-url-state'

import { getErrorMessage } from '@/shared/errors'

export const TransactionsOverviewPage = () => {
    const { month, filters, selectionKey, transactionSearch, reportCount } =
        useTransactionsLayoutContext()
    const params = useMemo(
        () => toTransactionOverviewRequestParams(month, filters),
        [month, filters],
    )
    const overviewQuery = useTransactionOverview(params)
    const refetchOverview = overviewQuery.refetch
    const retry = useCallback(() => void refetchOverview(), [refetchOverview])
    const overview = overviewQuery.data
    const total = overview?.totals.transactionCount
    const activeFilterCount = getActiveTransactionFilterCount(filters)

    useEffect(() => {
        reportCount(selectionKey, {
            total: typeof total === 'number' ? total : undefined,
            isLoading: overviewQuery.isLoading || overviewQuery.isFetching,
            isError:
                overviewQuery.isError ||
                (overviewQuery.data !== undefined && typeof total !== 'number'),
        })
    }, [
        selectionKey,
        reportCount,
        total,
        overviewQuery.isLoading,
        overviewQuery.isFetching,
        overviewQuery.isError,
        overviewQuery.data,
        retry,
    ])

    return (
        <section aria-labelledby="transactions-overview-heading">
            <h2 id="transactions-overview-heading" className="sr-only">
                Monthly transaction overview
            </h2>

            <div className="space-y-6">
                {(overviewQuery.isError && overview) ||
                (overview !== undefined && typeof total !== 'number') ? (
                    <Alert
                        variant="warning"
                        title={
                            overviewQuery.isError
                                ? 'Overview refresh failed'
                                : 'Transaction count unavailable'
                        }
                        description={
                            overviewQuery.isError
                                ? getErrorMessage(overviewQuery.error, '') ||
                                  'Your displayed data may be out of date. Please try again.'
                                : 'Transaction count metadata is unavailable. Please try again.'
                        }
                        action={{
                            label: 'Retry',
                            disabled: overviewQuery.isFetching,
                            onClick: retry,
                        }}
                        className="mb-0"
                    />
                ) : null}

                <QueryState
                    isLoading={overviewQuery.isLoading && !overview}
                    isError={overviewQuery.isError && !overview}
                    loadingLabel="Loading monthly overview"
                    errorTitle="Could not load transaction overview"
                    errorMessage={getErrorMessage(overviewQuery.error, '')}
                    fallbackErrorMessage="Please refresh and try again in a moment."
                    onRetry={retry}
                    className="mb-0"
                />

                {overview ? (
                    <div className="space-y-6">
                        {overview.totals.transactionCount === 0 ? (
                            <EmptyState
                                icon={Activity}
                                title={
                                    activeFilterCount > 0
                                        ? 'No matching transactions'
                                        : 'No transactions this month'
                                }
                                description={
                                    activeFilterCount > 0
                                        ? 'Try adjusting the applied filters to see other activity.'
                                        : 'Add a transaction to see monthly cash flow and spending.'
                                }
                                className="py-6"
                            />
                        ) : null}

                        <TransactionOverviewTotals totals={overview.totals} />
                        <div className="grid min-w-0 gap-4 xl:grid-cols-2">
                            <TransactionCashFlowChart dailyCashFlow={overview.dailyCashFlow} />
                            <TransactionExpenseBreakdown items={overview.expenseBreakdown} />
                        </div>
                        <TransactionActivityCounts counts={overview.counts} />

                        <div className="flex justify-start">
                            <Link
                                to={{ pathname: '/transactions/list', search: transactionSearch }}
                                className="inline-flex min-h-11 items-center rounded-md text-sm font-medium text-primary underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                            >
                                View transaction history
                            </Link>
                        </div>
                    </div>
                ) : null}
            </div>
        </section>
    )
}

export default TransactionsOverviewPage
