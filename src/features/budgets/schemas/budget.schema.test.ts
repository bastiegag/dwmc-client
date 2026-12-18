import { describe, expect, it } from 'vitest'

import { budgetFormSchema, budgetSectionFormSchema } from './budget.schema'

const validInput = {
    categoryId: 'category-1',
    budgetSectionId: 'budget-section-1',
    month: '2026-06',
}

describe('budgetFormSchema', () => {
    it.each([
        ['zero', '0', 0],
        ['positive integer', '125', 125],
        ['one decimal place', '1.2', 1.2],
        ['two decimal places', '125.50', 125.5],
        ['leading decimal point', '.25', 0.25],
        ['maximum backend amount', '9999999999.99', 9_999_999_999.99],
    ] as const)('accepts a %s budget amount', (_label, amount, expected) => {
        const result = budgetFormSchema.safeParse({ ...validInput, amount })

        expect(result.success).toBe(true)
        if (result.success) expect(result.data.amount).toBe(expected)
    })

    describe('budgetSectionFormSchema', () => {
        it('trims names and accepts up to 80 characters', () => {
            expect(
                budgetSectionFormSchema.parse({
                    name: '  Household  ',
                    month: '2026-06',
                }).name,
            ).toBe('Household')
            expect(
                budgetSectionFormSchema.safeParse({
                    name: 'x'.repeat(80),
                    month: '2026-06',
                }).success,
            ).toBe(true)
        })

        it('rejects empty names, names over 80 characters, and invalid months', () => {
            expect(
                budgetSectionFormSchema.safeParse({ name: '  ', month: '2026-06' }).success,
            ).toBe(false)
            expect(
                budgetSectionFormSchema.safeParse({
                    name: 'x'.repeat(81),
                    month: '2026-06',
                }).success,
            ).toBe(false)
            expect(
                budgetSectionFormSchema.safeParse({ name: 'Household', month: '2026-13' }).success,
            ).toBe(false)
        })
    })

    it.each([
        [''],
        ['  '],
        [null],
        [undefined],
        ['-1'],
        ['-0'],
        ['1.'],
        ['.'],
        ['1.234'],
        ['NaN'],
        ['Infinity'],
        ['-Infinity'],
        ['1e309'],
        ['not an amount'],
        [Number.NaN],
        [Number.POSITIVE_INFINITY],
        [9_999_999_999.99],
        ['10000000000'],
        ['10000000000.00'],
        ['9999999999.995'],
        [`1${'0'.repeat(100)}`],
    ] as const)('rejects invalid budget amount %s', (amount) => {
        expect(budgetFormSchema.safeParse({ ...validInput, amount }).success).toBe(false)
    })

    it('rejects invalid calendar months', () => {
        expect(
            budgetFormSchema.safeParse({
                ...validInput,
                month: '2026-13',
                amount: '0',
            }).success,
        ).toBe(false)
    })
})
