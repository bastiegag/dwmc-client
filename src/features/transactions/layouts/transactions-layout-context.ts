import { useOutletContext } from 'react-router-dom'

import type {
    Transaction,
    TransactionFilterValues,
} from '@/features/transactions/types/transaction.types'

export type TransactionCountReport = {
    total?: number
    isLoading: boolean
    isError: boolean
}

export type TransactionsLayoutContext = {
    month: string
    filters: TransactionFilterValues
    selectionKey: string
    transactionSearch: string
    sectionColorsById: Readonly<Record<string, string>>
    reportCount: (selectionKey: string, report: TransactionCountReport) => void
    openEdit: (transaction: Transaction) => void
}

export const useTransactionsLayoutContext = () => {
    const context = useOutletContext<TransactionsLayoutContext | undefined>()
    if (!context) {
        throw new Error('Transaction pages must be rendered inside TransactionsLayout.')
    }
    return context
}
