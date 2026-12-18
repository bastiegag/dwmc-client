import { useCallback, useEffect, useState } from 'react'

import { QueryState } from '@/components/feedback'
import { Alert } from '@/components/ui'

import EmptyTransactionsState from '@/features/transactions/components/EmptyTransactionsState'
import { PaginationControls } from '@/features/transactions/components/PaginationControls'
import TransactionList from '@/features/transactions/components/TransactionList'
import { useTransactions } from '@/features/transactions/hooks'
import { useTransactionsLayoutContext } from '@/features/transactions/layouts/transactions-layout-context'
import { toTransactionRequestParams } from '@/features/transactions/utils/transaction-url-state'

import { getErrorMessage } from '@/shared/errors'

export const TransactionsPage = () => {
    const { month, filters, selectionKey, sectionColorsById, reportCount, openEdit } =
        useTransactionsLayoutContext()
    const [paginationState, setPaginationState] = useState({ selectionKey: '', page: 1 })
    const page = paginationState.selectionKey === selectionKey ? paginationState.page : 1
    const transactionsQuery = useTransactions(toTransactionRequestParams(month, filters, page))
    const transactions = transactionsQuery.data?.data ?? []
    const pagination = transactionsQuery.data?.meta
    const hasTransactionsData = transactionsQuery.data !== undefined
    const total = transactionsQuery.data?.meta?.total
    const refetchTransactions = transactionsQuery.refetch
    const retry = useCallback(() => void refetchTransactions(), [refetchTransactions])

    useEffect(() => {
        reportCount(selectionKey, {
            total: typeof total === 'number' ? total : undefined,
            isLoading: transactionsQuery.isLoading || transactionsQuery.isFetching,
            isError:
                transactionsQuery.isError ||
                (transactionsQuery.data !== undefined && typeof total !== 'number'),
        })
    }, [
        selectionKey,
        reportCount,
        total,
        transactionsQuery.isLoading,
        transactionsQuery.isFetching,
        transactionsQuery.isError,
        transactionsQuery.data,
        retry,
    ])

    const handlePageChange = (nextPage: number) => {
        setPaginationState({ selectionKey, page: nextPage })
    }

    return (
        <section className="space-y-6" aria-label="Transaction history">
            {(transactionsQuery.isError && hasTransactionsData) ||
            (hasTransactionsData && typeof total !== 'number') ? (
                <Alert
                    variant={transactionsQuery.isError ? 'destructive' : 'warning'}
                    role="status"
                    title={
                        transactionsQuery.isError
                            ? 'Transaction list refresh failed'
                            : 'Transaction count unavailable'
                    }
                    description={
                        transactionsQuery.isError
                            ? getErrorMessage(transactionsQuery.error, '') ||
                              'Please try again in a moment.'
                            : 'Transaction count metadata is unavailable. Please try again.'
                    }
                    action={{
                        label: 'Retry',
                        disabled: transactionsQuery.isFetching,
                        onClick: retry,
                    }}
                    className="mb-0"
                />
            ) : null}

            <QueryState
                isLoading={transactionsQuery.isLoading && !hasTransactionsData}
                isError={transactionsQuery.isError && !hasTransactionsData}
                loadingLabel="Loading transactions"
                errorTitle="Could not load transactions"
                errorMessage={getErrorMessage(transactionsQuery.error, '')}
                fallbackErrorMessage="Please refresh and try again in a moment."
                onRetry={() => void transactionsQuery.refetch()}
                className="mb-0"
            />

            {hasTransactionsData && transactions.length === 0 ? <EmptyTransactionsState /> : null}

            {hasTransactionsData && transactions.length > 0 ? (
                <TransactionList
                    transactions={transactions}
                    onEdit={openEdit}
                    sectionColorsById={sectionColorsById}
                />
            ) : null}

            {hasTransactionsData && pagination ? (
                <PaginationControls
                    page={pagination.page}
                    totalPages={pagination.totalPages}
                    total={pagination.total}
                    onPageChange={handlePageChange}
                />
            ) : null}
        </section>
    )
}

export default TransactionsPage
