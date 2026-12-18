import { useCallback, useEffect, useMemo } from 'react'
import { useSearchParams } from 'react-router-dom'

import type { TransactionFilterValues } from '@/features/transactions/types/transaction.types'
import {
    buildTransactionSearchParams,
    normalizeLegacyTransactionSearchParams,
    parseTransactionUrlState,
} from '@/features/transactions/utils/transaction-url-state'

export const useTransactionUrlState = () => {
    const [searchParams, setSearchParams] = useSearchParams()
    const normalizedLegacySearchParams = useMemo(
        () => normalizeLegacyTransactionSearchParams(searchParams),
        [searchParams],
    )
    const currentSearchParams = normalizedLegacySearchParams ?? searchParams
    const { month, filters } = useMemo(
        () => parseTransactionUrlState(currentSearchParams),
        [currentSearchParams],
    )

    useEffect(() => {
        if (normalizedLegacySearchParams) {
            setSearchParams(normalizedLegacySearchParams, { replace: true })
        }
    }, [normalizedLegacySearchParams, setSearchParams])

    const updateMonth = useCallback(
        (nextMonth: string) => {
            setSearchParams(buildTransactionSearchParams(currentSearchParams, nextMonth, filters))
        },
        [currentSearchParams, filters, setSearchParams],
    )

    const updateFilters = useCallback(
        (nextFilters: TransactionFilterValues) => {
            setSearchParams(buildTransactionSearchParams(currentSearchParams, month, nextFilters))
        },
        [currentSearchParams, month, setSearchParams],
    )

    return { month, filters, updateMonth, updateFilters }
}
