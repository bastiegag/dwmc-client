import { format } from 'date-fns'

import { isValidDateOnly, parseDateOnly } from '@/shared/date'

export const getTransactionDateKey = (date: string): string => {
    const dateOnly = date.slice(0, 10)
    return isValidDateOnly(dateOnly) ? dateOnly : date
}

export const formatTransactionDate = (date: string, formatString = 'MMM d, yyyy'): string => {
    const dateKey = getTransactionDateKey(date)
    return isValidDateOnly(dateKey) ? format(parseDateOnly(dateKey), formatString) : date
}
