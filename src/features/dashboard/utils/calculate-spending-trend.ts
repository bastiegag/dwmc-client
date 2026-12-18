import { getDaysInMonth } from 'date-fns'

import type { TransactionOverview, TransactionOverviewDailyCashFlow } from '@/features/transactions'

import { parseDateOnly } from '@/shared/date'
import { toMoneyCents } from '@/shared/money'

export type SpendingTrendPoint = {
    day: number
    date: string
    current: number | null
    average: number | null
}

const getMonthDayCount = (month: string): number => getDaysInMonth(parseDateOnly(`${month}-01`))

const getExpenseCentsByDay = (
    dailyCashFlow: TransactionOverviewDailyCashFlow[],
): Map<number, bigint> =>
    new Map(
        dailyCashFlow.map((day) => [Number(day.date.slice(-2)), toMoneyCents(day.expenseTotal)]),
    )

export const calculateCumulativeExpenses = (
    month: string,
    dailyCashFlow: TransactionOverviewDailyCashFlow[],
): bigint[] => {
    const expensesByDay = getExpenseCentsByDay(dailyCashFlow)
    let cumulative = 0n

    return Array.from({ length: getMonthDayCount(month) }, (_, index) => {
        cumulative += expensesByDay.get(index + 1) ?? 0n
        return cumulative
    })
}

export const calculateHistoricalAverage = (
    currentMonth: string,
    historicalOverviews: [TransactionOverview, TransactionOverview, TransactionOverview],
): bigint[] | null => {
    const historicalCumulative = historicalOverviews.map((overview) =>
        calculateCumulativeExpenses(overview.month, overview.dailyCashFlow ?? []),
    )
    const currentMonthDays = getMonthDayCount(currentMonth)
    const average = Array.from({ length: currentMonthDays }, (_, index) => {
        const day = index + 1
        const total = historicalCumulative.reduce((sum, cumulative) => {
            return sum + (cumulative[Math.min(day, cumulative.length) - 1] ?? 0n)
        }, 0n)
        return (total + 1n) / 3n
    })

    return average.some((value) => value !== 0n) ? average : null
}

export const createSpendingTrendSeries = (
    month: string,
    currentOverview: TransactionOverview,
    historicalOverviews: [TransactionOverview, TransactionOverview, TransactionOverview] | null,
    today: string,
): SpendingTrendPoint[] => {
    const cumulative = calculateCumulativeExpenses(month, currentOverview.dailyCashFlow ?? [])
    const historicalAverage = historicalOverviews
        ? calculateHistoricalAverage(month, historicalOverviews)
        : null
    const monthDays = cumulative.length
    const isCurrentMonth = today.slice(0, 7) === month
    const throughDay = isCurrentMonth ? Number(today.slice(-2)) : monthDays

    return Array.from({ length: monthDays }, (_, index) => {
        const day = index + 1
        return {
            day,
            date: `${month}-${String(day).padStart(2, '0')}`,
            current: day <= throughDay ? Number(cumulative[index]) / 100 : null,
            average: historicalAverage ? Number(historicalAverage[index]) / 100 : null,
        }
    })
}
