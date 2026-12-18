import { describe, expect, it } from 'vitest'

import { calculateBudgetUsage } from './budget-progress'

describe('calculateBudgetUsage', () => {
    it.each([
        [100, 0, 0, 0],
        [100, 25, 25, 25],
        [100, 100, 100, 100],
        [100, 125, 125, 100],
        [100, -25, -25, 0],
    ])(
        'calculates usage from planned and spent amounts (%s planned, %s spent)',
        (planned, spent, percentage, visualProgress) => {
            expect(calculateBudgetUsage(planned, spent)).toEqual({
                percentage,
                visualProgress,
            })
        },
    )

    it.each([
        [0, 0, null, 0],
        [0, 25, null, 100],
        [-100, 25, null, 100],
    ])(
        'handles unavailable percentage for non-positive planned amounts (%s planned, %s spent)',
        (planned, spent, percentage, visualProgress) => {
            expect(calculateBudgetUsage(planned, spent)).toEqual({
                percentage,
                visualProgress,
            })
        },
    )

    it('preserves one-cent precision near the completion boundary', () => {
        expect(calculateBudgetUsage(1, 0.99)).toEqual({
            percentage: 99,
            visualProgress: 99,
        })
        expect(calculateBudgetUsage(1, 1)).toEqual({
            percentage: 100,
            visualProgress: 100,
        })
    })
})
