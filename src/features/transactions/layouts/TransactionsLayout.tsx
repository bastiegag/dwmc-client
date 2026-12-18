import { useCallback, useEffect, useMemo, useState } from 'react'
import { Outlet, useLocation } from 'react-router-dom'

import { PageHeader } from '@/components/layout'
import { Button, Stack } from '@/components/ui'

import { useAuth } from '@/features/auth'
import TransactionDialog from '@/features/transactions/components/TransactionDialog'
import TransactionFilterDialog from '@/features/transactions/components/TransactionFilterDialog'
import { TransactionOptionsState } from '@/features/transactions/components/TransactionOptionsState'
import {
    useCreateTransaction,
    useDeleteTransaction,
    useTransactionOptions,
    useUpdateTransaction,
} from '@/features/transactions/hooks'
import { useTransactionUrlState } from '@/features/transactions/hooks/use-transaction-url-state'
import type { TransactionFormValues } from '@/features/transactions/schemas/transaction.schema'
import type { Transaction } from '@/features/transactions/types/transaction.types'
import {
    toCreateTransactionPayload,
    toUpdateTransactionPayload,
} from '@/features/transactions/utils/to-create-transaction-payload'
import {
    getRememberedTransactionDate,
    rememberTransactionDate,
} from '@/features/transactions/utils/transaction-date-storage'
import {
    createTransactionFormValues,
    toTransactionFormValues,
} from '@/features/transactions/utils/transaction-form-values'
import {
    getActiveTransactionFilterCount,
    getTransactionNavigationSearch,
    getTransactionUrlStateKey,
} from '@/features/transactions/utils/transaction-url-state'

import { formatLocalDate } from '@/shared/date'
import { getErrorMessage } from '@/shared/errors'
import { addMonths, formatMonthLabel, getMonthRange, MonthNavigator } from '@/shared/month'
import { usePrimaryAction } from '@/shared/primary-action'

import type {
    TransactionCountReport,
    TransactionsLayoutContext,
} from './transactions-layout-context'

export const TransactionsLayout = () => {
    const location = useLocation()
    const { user } = useAuth()
    const { month, filters, updateMonth, updateFilters } = useTransactionUrlState()
    const selectionKey = getTransactionUrlStateKey(month, filters)
    const activeFilterCount = getActiveTransactionFilterCount(filters)
    const activeFilterIndicator =
        activeFilterCount > 0
            ? {
                  count: activeFilterCount,
                  accessibleLabel: `${activeFilterCount} active filter${activeFilterCount === 1 ? '' : 's'}`,
              }
            : undefined
    const [countReport, setCountReport] = useState<{
        selectionKey: string
        report: TransactionCountReport
    } | null>(null)
    const [isDialogOpen, setDialogOpen] = useState(false)
    const [isFilterDialogOpen, setFilterDialogOpen] = useState(false)
    const [activeTransaction, setActiveTransaction] = useState<Transaction | null>(null)
    const [formError, setFormError] = useState<string | null>(null)

    const { accountsQuery, sectionsQuery, sectionColorsById } = useTransactionOptions()
    const createMutation = useCreateTransaction()
    const updateMutation = useUpdateTransaction()
    const deleteMutation = useDeleteTransaction()

    const openCreate = useCallback(() => {
        setActiveTransaction(null)
        setFormError(null)
        setDialogOpen(true)
    }, [])

    const openEdit = useCallback((transaction: Transaction) => {
        setActiveTransaction(transaction)
        setFormError(null)
        setDialogOpen(true)
    }, [])

    usePrimaryAction({ label: 'Add transaction', onClick: openCreate })

    const accounts = useMemo(() => accountsQuery.data ?? [], [accountsQuery.data])
    const sections = useMemo(() => sectionsQuery.data ?? [], [sectionsQuery.data])
    useEffect(() => {
        const accountIdIsMissing =
            accountsQuery.isSuccess &&
            filters.accountId !== undefined &&
            !accounts.some(({ id }) => id === filters.accountId)
        const categoryIds = new Set(
            sections.flatMap((section) => section.categories.map(({ id }) => id)),
        )
        const categoryIdIsMissing =
            sectionsQuery.isSuccess &&
            filters.categoryId !== undefined &&
            !categoryIds.has(filters.categoryId)

        if (accountIdIsMissing || categoryIdIsMissing) {
            updateFilters({
                ...filters,
                ...(accountIdIsMissing ? { accountId: undefined } : {}),
                ...(categoryIdIsMissing ? { categoryId: undefined } : {}),
            })
        }
    }, [
        accounts,
        accountsQuery.isSuccess,
        filters,
        sections,
        sectionsQuery.isSuccess,
        updateFilters,
    ])
    const transactionOptionsState = (
        <TransactionOptionsState
            accounts={{
                hasData: accountsQuery.data !== undefined,
                isLoading: accountsQuery.isLoading,
                isFetching: accountsQuery.isFetching,
                error: accountsQuery.error,
                onRetry: () => void accountsQuery.refetch(),
            }}
            categories={{
                hasData: sectionsQuery.data !== undefined,
                isLoading: sectionsQuery.isLoading,
                isFetching: sectionsQuery.isFetching,
                error: sectionsQuery.error,
                onRetry: () => void sectionsQuery.refetch(),
            }}
            showLoading={isDialogOpen || isFilterDialogOpen}
        />
    )

    const reportCount = useCallback(
        (reportSelectionKey: string, report: TransactionCountReport) => {
            setCountReport({ selectionKey: reportSelectionKey, report })
        },
        [],
    )

    const transactionSearch = useMemo(
        () => getTransactionNavigationSearch(location.search),
        [location.search],
    )

    const currentCount = countReport?.selectionKey === selectionKey ? countReport.report : undefined
    const countIsLoading = !currentCount || currentCount.isLoading
    const countIsError = Boolean(currentCount?.isError)
    const countSubtitle = countIsError
        ? 'Transaction count unavailable'
        : typeof currentCount?.total === 'number'
          ? `${currentCount.total} ${currentCount.total === 1 ? 'transaction' : 'transactions'}`
          : undefined

    const openDialogChange = useCallback((open: boolean) => {
        if (open) return
        setDialogOpen(false)
        setActiveTransaction(null)
        setFormError(null)
    }, [])

    const handleSubmit = async (values: TransactionFormValues) => {
        try {
            if (activeTransaction) {
                await updateMutation.mutateAsync({
                    id: activeTransaction.id,
                    input: toUpdateTransactionPayload(values),
                })
            } else {
                await createMutation.mutateAsync(toCreateTransactionPayload(values))
                rememberTransactionDate(user?.id, values.date.slice(0, 7), values.date)
            }
            setDialogOpen(false)
        } catch (error) {
            setFormError(getErrorMessage(error, 'Unable to save transaction. Please try again.'))
        }
    }

    const handleDelete = () => {
        if (!activeTransaction) return
        return deleteMutation.mutateAsync(activeTransaction.id)
    }

    const dialogInitialValues = useMemo<TransactionFormValues>(() => {
        if (activeTransaction) {
            return toTransactionFormValues(activeTransaction)
        }

        const { startDate, endDate } = getMonthRange(month)
        const rememberedDate = getRememberedTransactionDate(user?.id, month)
        const today = formatLocalDate()
        const date = rememberedDate ?? (today >= startDate && today <= endDate ? today : startDate)

        return createTransactionFormValues(date)
    }, [activeTransaction, month, user?.id])

    const context = useMemo<TransactionsLayoutContext>(
        () => ({
            month,
            filters,
            selectionKey,
            transactionSearch,
            sectionColorsById,
            reportCount,
            openEdit,
        }),
        [month, filters, selectionKey, transactionSearch, sectionColorsById, reportCount, openEdit],
    )

    return (
        <>
            <PageHeader
                id="transactions-heading"
                title="Transactions"
                description="Explore and manage your transactions"
                hideTitle
            />

            <section aria-labelledby="transactions-heading">
                <Stack gap={4}>
                    <MonthNavigator
                        label={formatMonthLabel(month, 'en-CA')}
                        subtitle={countSubtitle}
                        isSubtitleLoading={countIsLoading && !countIsError}
                        onPreviousMonth={() => updateMonth(addMonths(month, -1))}
                        onNextMonth={() => updateMonth(addMonths(month, 1))}
                        onCenterClick={() => setFilterDialogOpen(true)}
                        centerActionLabel="Open transaction filters"
                        centerActionIndicator={activeFilterIndicator}
                    />

                    <div className="hidden justify-end lg:flex">
                        <Button onClick={openCreate}>Add transaction</Button>
                    </div>

                    <Stack gap={3}>
                        {!isDialogOpen && !isFilterDialogOpen ? transactionOptionsState : null}
                        <Outlet context={context} />
                    </Stack>
                </Stack>

                <TransactionFilterDialog
                    open={isFilterDialogOpen}
                    filters={filters}
                    accounts={accounts}
                    sections={sections}
                    optionsState={transactionOptionsState}
                    onOpenChange={setFilterDialogOpen}
                    onApply={updateFilters}
                />

                <TransactionDialog
                    open={isDialogOpen}
                    mode={activeTransaction ? 'edit' : 'create'}
                    accounts={accounts}
                    sections={sections}
                    optionsAvailable={{
                        accounts: accountsQuery.data !== undefined,
                        categories: sectionsQuery.data !== undefined,
                    }}
                    optionsState={transactionOptionsState}
                    initialValues={dialogInitialValues}
                    isPending={createMutation.isPending || updateMutation.isPending}
                    isDeletePending={deleteMutation.isPending}
                    errorMessage={formError}
                    onOpenChange={openDialogChange}
                    onSubmit={handleSubmit}
                    onDelete={activeTransaction ? handleDelete : undefined}
                />
            </section>
        </>
    )
}

export default TransactionsLayout
