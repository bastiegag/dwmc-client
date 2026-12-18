import { describe, expect, it } from 'vitest'

import { calculateSavingsGoalProgress } from './calculate-savings-goal-progress'

describe('calculateSavingsGoalProgress', () => {
    it.each([
        [-100, 1000, -10, 0],
        [0, 1000, 0, 0],
        [250, 1000, 25, 25],
        [500, 1000, 50, 50],
        [1000, 1000, 100, 100],
        [1250, 1000, 125, 100],
    ])(
        'calculates actual and visual progress for %s balance and %s goal',
        (balance, goal, percentage, visualProgress) => {
            expect(calculateSavingsGoalProgress(balance, goal)).toEqual({
                percentage,
                visualProgress,
            })
        },
    )

    it.each([null, undefined, 0, -100, Number.NaN, Number.POSITIVE_INFINITY])(
        'does not produce progress for an invalid goal (%s)',
        (goal) => {
            expect(calculateSavingsGoalProgress(500, goal)).toEqual({
                percentage: null,
                visualProgress: 0,
            })
        },
    )

    it('uses monetary precision without prematurely completing the visual progress', () => {
        expect(calculateSavingsGoalProgress(0.99, 1)).toEqual({
            percentage: 99,
            visualProgress: 99,
        })
    })
})
