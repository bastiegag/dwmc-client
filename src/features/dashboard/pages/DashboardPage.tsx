import { useEffect, useMemo, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'

import { Alert } from '@/components/ui'

import { calculateAccountsSummary, useAccounts } from '@/features/accounts'
import { useAuth } from '@/features/auth'
import { useBudgets } from '@/features/budgets'
import { DashboardAccountsCard } from '@/features/dashboard/components/DashboardAccountsCard'
import { DashboardBudgetCard } from '@/features/dashboard/components/DashboardBudgetCard'
import { DashboardCalendarCard } from '@/features/dashboard/components/DashboardCalendarCard'
import { DashboardSavingsGoalsCard } from '@/features/dashboard/components/DashboardSavingsGoalsCard'
import { DashboardSpendingTrendCard } from '@/features/dashboard/components/DashboardSpendingTrendCard'
import RecentTransactionsCard from '@/features/dashboard/components/RecentTransactionsCard'
import SummaryCards from '@/features/dashboard/components/SummaryCards'
import { useMonthlySummary } from '@/features/dashboard/hooks/use-monthly-summary'
import {
    createTransactionFormValues,
    getRememberedTransactionDate,
    rememberTransactionDate,
    toCreateTransactionPayload,
    toTransactionFormValues,
    toUpdateTransactionPayload,
    TransactionDialog,
    type TransactionFormValues,
    TransactionOptionsState,
    useCreateTransaction,
    useDeleteTransaction,
    useTransaction,
    useTransactionOptions,
    useTransactionOverview,
    useUpdateTransaction,
} from '@/features/transactions'

import { formatLocalDate, formatLocalizedDate } from '@/shared/date'
import { getErrorMessage } from '@/shared/errors'
import { addMonths, getCurrentMonth, useCurrentMonth } from '@/shared/month'
import { usePrimaryAction } from '@/shared/primary-action'

export const DashboardPage = () => {
    const month = useCurrentMonth()
    const [today, setToday] = useState(() => new Date())
    const [calendarMonth, setCalendarMonth] = useState(getCurrentMonth)
    const previousCurrentMonth = useRef(month)
    const [searchParams, setSearchParams] = useSearchParams()
    const { user } = useAuth()
    const summaryQuery = useMonthlySummary({ month, recentLimit: 5 })
    const data = summaryQuery.data
    const accountsQuery = useAccounts()
    const budgetsQuery = useBudgets({ month })
    const calendarOverviewQuery = useTransactionOverview({ month: calendarMonth })
    const spendingOverviewQuery = useTransactionOverview({ month })
    const previousMonthOverviewQuery = useTransactionOverview({ month: addMonths(month, -1) })
    const twoMonthsAgoOverviewQuery = useTransactionOverview({ month: addMonths(month, -2) })
    const threeMonthsAgoOverviewQuery = useTransactionOverview({ month: addMonths(month, -3) })
    const [dialogMode, setDialogMode] = useState<'create' | 'edit' | null>(null)
    const [activeTransactionId, setActiveTransactionId] = useState<string | null>(null)
    const isDialogOpen = dialogMode !== null
    const summarySectionColorsById = useMemo(() => {
        const colors: Record<string, string> = {}
        for (const { section } of [
            ...(data?.topExpenseCategories ?? []),
            ...(data?.topIncomeCategories ?? []),
        ]) {
            if (section) colors[section.id] = section.color
        }
        return colors
    }, [data?.topExpenseCategories, data?.topIncomeCategories])
    const hasMissingRecentSectionColor =
        data?.recentTransactions.some(
            ({ category }) =>
                category?.sectionId && summarySectionColorsById[category.sectionId] === undefined,
        ) ?? false
    const {
        accountsQuery: transactionAccountsQuery,
        sectionsQuery,
        sectionColorsById: optionSectionColorsById,
    } = useTransactionOptions({
        accountsEnabled: false,
        sectionsEnabled: isDialogOpen || hasMissingRecentSectionColor,
    })
    const sectionColorsById = useMemo(
        () => ({ ...summarySectionColorsById, ...optionSectionColorsById }),
        [summarySectionColorsById, optionSectionColorsById],
    )
    const createTransaction = useCreateTransaction()
    const updateTransaction = useUpdateTransaction()
    const deleteTransaction = useDeleteTransaction()
    const transactionQuery = useTransaction(activeTransactionId ?? '')
    const [formError, setFormError] = useState<string | null>(null)

    useEffect(() => {
        if (calendarMonth === previousCurrentMonth.current) {
            setCalendarMonth(month)
        }
        previousCurrentMonth.current = month
    }, [calendarMonth, month])

    useEffect(() => {
        const now = new Date()
        const nextLocalMidnight = new Date(now)
        nextLocalMidnight.setHours(24, 0, 0, 0)
        const timeout = window.setTimeout(
            () => setToday(new Date()),
            nextLocalMidnight.getTime() - now.getTime(),
        )

        return () => window.clearTimeout(timeout)
    }, [today])

    useEffect(() => {
        if (!searchParams.has('month')) return

        const canonicalSearchParams = new URLSearchParams(searchParams)
        canonicalSearchParams.delete('month')
        setSearchParams(canonicalSearchParams, { replace: true })
    }, [searchParams, setSearchParams])

    const openCreate = () => {
        setActiveTransactionId(null)
        setFormError(null)
        setDialogMode('create')
    }

    const openEdit = (transactionId: string) => {
        setActiveTransactionId(transactionId)
        setFormError(null)
        setDialogMode('edit')
    }

    usePrimaryAction({
        label: 'Add transaction',
        onClick: openCreate,
    })

    const transactionOptionsState = (
        <TransactionOptionsState
            accounts={{
                hasData: transactionAccountsQuery.data !== undefined,
                isLoading: transactionAccountsQuery.isLoading,
                isFetching: transactionAccountsQuery.isFetching,
                error: transactionAccountsQuery.error,
                onRetry: () => void transactionAccountsQuery.refetch(),
            }}
            categories={{
                hasData: sectionsQuery.data !== undefined,
                isLoading: sectionsQuery.isLoading,
                isFetching: sectionsQuery.isFetching,
                error: sectionsQuery.error,
                onRetry: () => void sectionsQuery.refetch(),
            }}
            showLoading={isDialogOpen}
        />
    )

    const closeDialog = () => {
        setDialogMode(null)
        setActiveTransactionId(null)
        setFormError(null)
    }

    const handleSubmit = async (values: TransactionFormValues) => {
        try {
            if (dialogMode === 'edit') {
                if (!transactionQuery.data) {
                    setFormError('Unable to load transaction details. Please retry.')
                    return
                }
                await updateTransaction.mutateAsync({
                    id: transactionQuery.data.id,
                    input: toUpdateTransactionPayload(values),
                })
            } else if (dialogMode === 'create') {
                await createTransaction.mutateAsync(toCreateTransactionPayload(values))
                rememberTransactionDate(user?.id, month, values.date)
            }
            closeDialog()
        } catch (err) {
            setFormError(getErrorMessage(err, 'Unable to save transaction.'))
        }
    }

    const handleDelete = async () => {
        if (!transactionQuery.data) {
            throw new Error('Unable to load transaction details. Please retry.')
        }
        await deleteTransaction.mutateAsync(transactionQuery.data.id)
        closeDialog()
    }

    const dialogInitialValues = useMemo<TransactionFormValues | undefined>(() => {
        const transaction = transactionQuery.data
        if (dialogMode === 'edit' && transaction) {
            return toTransactionFormValues(transaction)
        }
        if (dialogMode !== 'create') return undefined

        const lastDate = getRememberedTransactionDate(user?.id, month)
        const today = formatLocalDate()
        let defaultDate = today
        if (lastDate && lastDate.startsWith(month)) {
            defaultDate = lastDate
        }

        return createTransactionFormValues(defaultDate)
    }, [dialogMode, month, transactionQuery.data, user?.id])

    return (
        <>
            <section className="space-y-6" aria-labelledby="dashboard-heading">
                <h1 id="dashboard-heading" className="sr-only">
                    Dashboard
                </h1>
                <p className="text-center text-sm font-medium text-muted-foreground">
                    <time dateTime={formatLocalDate(today)}>{formatLocalizedDate(today)}</time>
                </p>

                {!isDialogOpen && hasMissingRecentSectionColor && sectionsQuery.error ? (
                    <Alert
                        variant={sectionsQuery.data ? 'warning' : 'destructive'}
                        role={sectionsQuery.data ? 'status' : undefined}
                        title={
                            sectionsQuery.data
                                ? 'Category colors could not be refreshed'
                                : 'Could not load category colors'
                        }
                        description={getErrorMessage(
                            sectionsQuery.error,
                            'Unable to load category colors for recent transactions.',
                        )}
                        action={{
                            label: 'Retry categories',
                            disabled: sectionsQuery.isFetching,
                            onClick: () => void sectionsQuery.refetch(),
                        }}
                        className="mb-0"
                    />
                ) : null}

                <SummaryCards
                    month={month}
                    currentBalance={
                        accountsQuery.data
                            ? calculateAccountsSummary(accountsQuery.data).netBalance
                            : null
                    }
                    isBalanceLoading={accountsQuery.isLoading && !accountsQuery.data}
                    summary={data}
                    isSummaryLoading={summaryQuery.isLoading}
                    isSummaryError={summaryQuery.isError}
                    isSummaryFetching={summaryQuery.isFetching}
                    summaryErrorMessage={
                        summaryQuery.isError ? getErrorMessage(summaryQuery.error, '') : null
                    }
                    onRetrySummary={() => void summaryQuery.refetch()}
                />

                <div className="grid min-w-0 grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
                    <DashboardSpendingTrendCard
                        month={month}
                        currentOverview={spendingOverviewQuery.data}
                        historicalOverviews={[
                            previousMonthOverviewQuery.data,
                            twoMonthsAgoOverviewQuery.data,
                            threeMonthsAgoOverviewQuery.data,
                        ]}
                        isCurrentLoading={spendingOverviewQuery.isLoading}
                        isCurrentError={spendingOverviewQuery.isError}
                        isCurrentFetching={spendingOverviewQuery.isFetching}
                        currentErrorMessage={
                            spendingOverviewQuery.isError
                                ? getErrorMessage(spendingOverviewQuery.error, '')
                                : null
                        }
                        isHistoricalLoading={
                            previousMonthOverviewQuery.isLoading ||
                            twoMonthsAgoOverviewQuery.isLoading ||
                            threeMonthsAgoOverviewQuery.isLoading
                        }
                        isHistoricalError={
                            previousMonthOverviewQuery.isError ||
                            twoMonthsAgoOverviewQuery.isError ||
                            threeMonthsAgoOverviewQuery.isError
                        }
                        historicalErrorMessage={
                            previousMonthOverviewQuery.error
                                ? getErrorMessage(previousMonthOverviewQuery.error, '')
                                : twoMonthsAgoOverviewQuery.error
                                  ? getErrorMessage(twoMonthsAgoOverviewQuery.error, '')
                                  : threeMonthsAgoOverviewQuery.error
                                    ? getErrorMessage(threeMonthsAgoOverviewQuery.error, '')
                                    : null
                        }
                        onRetryCurrent={() => void spendingOverviewQuery.refetch()}
                        onRetryHistorical={() => {
                            void previousMonthOverviewQuery.refetch()
                            void twoMonthsAgoOverviewQuery.refetch()
                            void threeMonthsAgoOverviewQuery.refetch()
                        }}
                    />
                    <DashboardCalendarCard
                        month={calendarMonth}
                        overview={calendarOverviewQuery.data}
                        isLoading={calendarOverviewQuery.isLoading}
                        isError={calendarOverviewQuery.isError}
                        isFetching={calendarOverviewQuery.isFetching}
                        errorMessage={
                            calendarOverviewQuery.isError
                                ? getErrorMessage(calendarOverviewQuery.error, '')
                                : null
                        }
                        onRetry={() => void calendarOverviewQuery.refetch()}
                        onMonthChange={setCalendarMonth}
                    />
                    <DashboardBudgetCard
                        budgets={budgetsQuery.data}
                        month={month}
                        isLoading={budgetsQuery.isLoading}
                        isError={budgetsQuery.isError}
                        isFetching={budgetsQuery.isFetching}
                        errorMessage={
                            budgetsQuery.isError ? getErrorMessage(budgetsQuery.error, '') : null
                        }
                        onRetry={() => void budgetsQuery.refetch()}
                    />
                    <DashboardAccountsCard
                        accounts={accountsQuery.data}
                        isLoading={accountsQuery.isLoading}
                        isError={accountsQuery.isError}
                        isFetching={accountsQuery.isFetching}
                        errorMessage={
                            accountsQuery.isError ? getErrorMessage(accountsQuery.error, '') : null
                        }
                        onRetry={() => void accountsQuery.refetch()}
                    />
                    <DashboardSavingsGoalsCard
                        accounts={accountsQuery.data}
                        isLoading={accountsQuery.isLoading}
                        isError={accountsQuery.isError}
                    />
                </div>

                <RecentTransactionsCard
                    transactions={data?.recentTransactions ?? []}
                    isDataAvailable={data !== undefined}
                    isLoading={summaryQuery.isLoading}
                    isError={summaryQuery.isError}
                    sectionColorsById={sectionColorsById}
                    month={month}
                    onEdit={openEdit}
                />
            </section>
            <TransactionDialog
                open={isDialogOpen}
                mode={dialogMode === 'edit' ? 'edit' : 'create'}
                accounts={transactionAccountsQuery.data ?? []}
                sections={sectionsQuery.data ?? []}
                optionsAvailable={{
                    accounts: transactionAccountsQuery.data !== undefined,
                    categories: sectionsQuery.data !== undefined,
                }}
                optionsState={transactionOptionsState}
                initialValues={dialogInitialValues}
                isPending={createTransaction.isPending || updateTransaction.isPending}
                isDeletePending={deleteTransaction.isPending}
                errorMessage={formError}
                detailsLoading={dialogMode === 'edit' && transactionQuery.isLoading}
                detailsError={
                    dialogMode === 'edit' && transactionQuery.isError && !transactionQuery.data
                        ? getErrorMessage(transactionQuery.error, '')
                        : null
                }
                onRetryDetails={() => void transactionQuery.refetch()}
                onOpenChange={(open) => {
                    if (!open) closeDialog()
                }}
                onSubmit={handleSubmit}
                onDelete={dialogMode === 'edit' ? handleDelete : undefined}
            />
        </>
    )
}

export default DashboardPage
