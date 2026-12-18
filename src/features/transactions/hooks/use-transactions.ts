import { useQuery } from '@tanstack/react-query'

import {
    getTransactionOverview,
    getTransactions,
} from '@/features/transactions/api/transactions.api'
import type {
    GetTransactionOverviewParams,
    GetTransactionsParams,
} from '@/features/transactions/types/transaction.types'
import { normalizeTransactionFilterValues } from '@/features/transactions/utils/transaction-url-state'

const normalizeOverviewParams = (params: GetTransactionOverviewParams) => ({
    month: params.month,
    ...normalizeTransactionFilterValues({
        search: params.search ?? '',
        ...(params.type ? { type: params.type } : {}),
        ...(params.accountId ? { accountId: params.accountId } : {}),
        ...(params.categoryId ? { categoryId: params.categoryId } : {}),
    }),
})

export const transactionQueryKeys = {
    all: ['transactions'] as const,
    lists: () => [...transactionQueryKeys.all, 'list'] as const,
    list: (filters?: GetTransactionsParams) =>
        [...transactionQueryKeys.lists(), filters ?? {}] as const,
    overviews: () => [...transactionQueryKeys.all, 'overview'] as const,
    overview: (params: GetTransactionOverviewParams) =>
        [...transactionQueryKeys.overviews(), normalizeOverviewParams(params)] as const,
    detail: (id: string) => [...transactionQueryKeys.all, 'detail', id] as const,
}

export const useTransactions = (params?: GetTransactionsParams) => {
    return useQuery({
        queryKey: transactionQueryKeys.list(params),
        queryFn: () => getTransactions(params),
    })
}

export const useTransactionOverview = (params: GetTransactionOverviewParams) => {
    const normalizedParams = normalizeOverviewParams(params)
    return useQuery({
        queryKey: transactionQueryKeys.overview(params),
        queryFn: () => getTransactionOverview(normalizedParams),
    })
}
