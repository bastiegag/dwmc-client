import { describe, expect, it } from 'vitest'

import type { TransactionOverviewDailyCashFlow } from '@/features/transactions'

import { fromMoneyCents } from '@/shared/money'

import {
    calculateCumulativeExpenses,
    calculateHistoricalAverage,
    createSpendingTrendSeries,
} from './calculate-spending-trend'

const daily = (
    month: string,
    expenses: Record<number, number>,
): TransactionOverviewDailyCashFlow[] =>
    Object.entries(expenses).map(([day, expenseTotal]) => ({
        date: `${month}-${day.padStart(2, '0')}`,
        incomeTotal: 0,
        expenseTotal,
        transferTotal: 0,
        netTotal: -expenseTotal,
    }))

const overview = (month: string, expenses: Record<number, number>) => ({
    month,
    totals: {
        incomeTotal: 0,
        expenseTotal: Object.values(expenses).reduce((sum, value) => sum + value, 0),
        transferTotal: 0,
        netTotal: 0,
        transactionCount: Object.keys(expenses).length,
    },
    counts: { income: 0, expense: Object.keys(expenses).length, transfer: 0 },
    dailyCashFlow: daily(month, expenses),
    expenseBreakdown: [],
})

describe('calculateCumulativeExpenses', () => {
    it('accumulates expense values in integer cents and preserves quiet days', () => {
        const values = calculateCumulativeExpenses(
            '2026-06',
            daily('2026-06', { 2: 25, 4: 75, 5: 50 }),
        )

        expect(values.slice(0, 6).map(fromMoneyCents)).toEqual([0, 25, 25, 100, 150, 150])
    })
})

describe('calculateHistoricalAverage', () => {
    it('aligns three historical months and carries short months forward', () => {
        const average = calculateHistoricalAverage('2026-03', [
            overview('2026-02', { 1: 1.01, 28: 2.01 }),
            overview('2026-01', { 1: 2.02, 31: 3.02 }),
            overview('2025-12', { 1: 3.03, 31: 4.03 }),
        ])

        expect(average).not.toBeNull()
        expect(fromMoneyCents(average![0])).toBe(2.02)
        expect(fromMoneyCents(average![27])).toBe(2.69)
        expect(fromMoneyCents(average![28])).toBe(2.69)
    })

    it('omits a comparison when all loaded months have no expenses', () => {
        expect(
            calculateHistoricalAverage('2026-06', [
                overview('2026-05', {}),
                overview('2026-04', {}),
                overview('2026-03', {}),
            ]),
        ).toBeNull()
    })
})

describe('createSpendingTrendSeries', () => {
    it('stops actual spending at today and leaves future values unavailable', () => {
        const series = createSpendingTrendSeries(
            '2026-06',
            overview('2026-06', { 2: 25, 20: 100 }),
            null,
            '2026-06-15',
        )

        expect(series[1].current).toBe(25)
        expect(series[14].current).toBe(25)
        expect(series[19].current).toBeNull()
    })
})
