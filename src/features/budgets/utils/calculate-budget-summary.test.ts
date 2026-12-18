import { describe, expect, it } from 'vitest'

import { createBudget } from '@/test/fixtures/domain'

import { calculateBudgetSummary } from './calculate-budget-summary'

describe('calculateBudgetSummary', () => {
    it('sums planned, spent, and remaining amounts at integer-cent precision', () => {
        expect(
            calculateBudgetSummary([
                createBudget({
                    amount: 0.1,
                    spent: 0.05,
                    remaining: 0.05,
                    isOverBudget: false,
                }),
                createBudget({
                    id: 'budget-2',
                    amount: 0.2,
                    spent: 0.1,
                    remaining: 0.1,
                    isOverBudget: false,
                }),
            ]),
        ).toMatchObject({
            totalPlanned: 0.3,
            totalSpent: 0.15,
            totalRemaining: 0.15,
            usagePercent: 50,
            visualProgress: 50,
            overBudgetCount: 0,
            isOverallOverBudget: false,
        })
    })

    it('retains the actual overspend percentage while clamping only the visual value', () => {
        expect(
            calculateBudgetSummary([
                createBudget({
                    amount: 100,
                    spent: 125,
                    remaining: -25,
                    isOverBudget: true,
                }),
            ]),
        ).toMatchObject({
            totalRemaining: -25,
            usagePercent: 125,
            visualProgress: 100,
            overBudgetCount: 1,
            isOverallOverBudget: true,
        })
    })

    it('handles zero planned amounts and no budget categories', () => {
        expect(
            calculateBudgetSummary([
                createBudget({
                    amount: 0,
                    spent: 25,
                    remaining: -25,
                    isOverBudget: true,
                }),
            ]),
        ).toMatchObject({
            totalPlanned: 0,
            totalSpent: 25,
            totalRemaining: -25,
            usagePercent: null,
            visualProgress: 100,
        })

        expect(calculateBudgetSummary([])).toMatchObject({
            totalPlanned: 0,
            totalSpent: 0,
            totalRemaining: 0,
            usagePercent: null,
            visualProgress: 0,
            overBudgetCount: 0,
        })
    })
})
