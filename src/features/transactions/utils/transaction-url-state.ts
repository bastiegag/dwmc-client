import type {
    GetTransactionOverviewParams,
    GetTransactionsParams,
    TransactionFilterValues,
    TransactionType,
} from '@/features/transactions/types/transaction.types'

import { isValidDateOnly } from '@/shared/date'
import { getCurrentMonth, isValidMonth } from '@/shared/month'

export const TRANSACTION_SEARCH_MAX_LENGTH = 120

const controlledSearchParams = [
    'month',
    'period',
    'week',
    'year',
    'startDate',
    'endDate',
    'search',
    'type',
    'accountId',
    'categoryId',
    'page',
]

const legacyPeriodParams = ['period', 'week', 'year', 'startDate', 'endDate']

const isTransactionType = (value: string | null): value is TransactionType =>
    value === 'INCOME' || value === 'EXPENSE' || value === 'TRANSFER'

export const normalizeTransactionFilterValues = (
    filters: TransactionFilterValues,
): TransactionFilterValues => {
    const search = filters.search.trim()
    const accountId = filters.accountId?.trim()
    const categoryId = filters.categoryId?.trim()
    const type = filters.type && isTransactionType(filters.type) ? filters.type : undefined

    return {
        search,
        ...(type ? { type } : {}),
        ...(accountId ? { accountId } : {}),
        ...(categoryId ? { categoryId } : {}),
    }
}

export const getActiveTransactionFilterCount = (filters: TransactionFilterValues): number => {
    const normalizedFilters = normalizeTransactionFilterValues(filters)
    return [
        normalizedFilters.type,
        normalizedFilters.accountId,
        normalizedFilters.categoryId,
        normalizedFilters.search,
    ].filter(Boolean).length
}

const getLegacyMonth = (searchParams: URLSearchParams): string | undefined => {
    const month = searchParams.get('month')
    if (isValidMonth(month)) return month

    const period = searchParams.get('period')
    if (period === 'weekly') {
        const week = searchParams.get('week')
        return week && isValidDateOnly(week) ? week.slice(0, 7) : undefined
    }
    if (period === 'yearly') {
        const year = searchParams.get('year')
        if (year && /^\d{4}$/.test(year) && Number(year) >= 1) return `${year}-01`
    }
    if (period === 'custom' || !period) {
        const startDate = searchParams.get('startDate')
        return startDate && isValidDateOnly(startDate) ? startDate.slice(0, 7) : undefined
    }

    return undefined
}

export const normalizeLegacyTransactionSearchParams = (
    searchParams: URLSearchParams,
): URLSearchParams | null => {
    if (!legacyPeriodParams.some((key) => searchParams.has(key))) return null

    const normalized = new URLSearchParams(searchParams)
    legacyPeriodParams.forEach((key) => normalized.delete(key))
    normalized.set('month', getLegacyMonth(searchParams) ?? getCurrentMonth())
    if (searchParams.get('period') !== 'monthly') normalized.delete('page')
    return normalized
}

export const parseTransactionUrlState = (searchParams: URLSearchParams) => {
    const rawSearch = searchParams.get('search')?.trim() ?? ''
    const rawAccountId = searchParams.get('accountId')?.trim()
    const rawCategoryId = searchParams.get('categoryId')?.trim()
    const rawType = searchParams.get('type')

    const filters = normalizeTransactionFilterValues({
        search: rawSearch.length <= TRANSACTION_SEARCH_MAX_LENGTH ? rawSearch : '',
        ...(isTransactionType(rawType) ? { type: rawType } : {}),
        ...(rawAccountId ? { accountId: rawAccountId } : {}),
        ...(rawCategoryId ? { categoryId: rawCategoryId } : {}),
    })

    const monthParam = searchParams.get('month')
    return {
        month: isValidMonth(monthParam) ? monthParam : getCurrentMonth(),
        filters,
    }
}

export const buildTransactionSearchParams = (
    current: URLSearchParams,
    month: string,
    filters: TransactionFilterValues,
): URLSearchParams => {
    if (!isValidMonth(month)) throw new RangeError('Invalid transaction month.')

    const searchParams = new URLSearchParams(current)
    controlledSearchParams.forEach((key) => searchParams.delete(key))
    searchParams.set('month', month)

    const normalizedFilters = normalizeTransactionFilterValues(filters)
    if (normalizedFilters.search) searchParams.set('search', normalizedFilters.search)
    if (normalizedFilters.type) searchParams.set('type', normalizedFilters.type)
    if (normalizedFilters.accountId) searchParams.set('accountId', normalizedFilters.accountId)
    if (normalizedFilters.categoryId) searchParams.set('categoryId', normalizedFilters.categoryId)

    return searchParams
}

export const getTransactionNavigationSearch = (search: string): string => {
    const current = new URLSearchParams(search)
    const normalizedCurrent = normalizeLegacyTransactionSearchParams(current) ?? current
    const { month, filters } = parseTransactionUrlState(normalizedCurrent)
    const normalized = buildTransactionSearchParams(normalizedCurrent, month, filters).toString()
    return normalized ? `?${normalized}` : ''
}

export const toTransactionRequestParams = (
    month: string,
    filters: TransactionFilterValues,
    page: number,
): GetTransactionsParams => {
    if (!isValidMonth(month)) throw new RangeError('Invalid transaction month.')
    return {
        month,
        ...normalizeTransactionFilterValues(filters),
        page,
    }
}

export const toTransactionOverviewRequestParams = (
    month: string,
    filters: TransactionFilterValues,
): GetTransactionOverviewParams => {
    if (!isValidMonth(month)) throw new RangeError('Invalid transaction month.')
    return {
        month,
        ...normalizeTransactionFilterValues(filters),
    }
}

export const getTransactionUrlStateKey = (
    month: string,
    filters: TransactionFilterValues,
): string => JSON.stringify([month, normalizeTransactionFilterValues(filters)])
