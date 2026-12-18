import { describe, expect, it } from 'vitest'

import { fromMoneyCents, toMoneyCents } from './money'

describe('decimal-safe money arithmetic', () => {
    it.each([
        ['0', 0n],
        ['1.2', 120n],
        ['-0.1', -10n],
        ['123456789.99', 12_345_678_999n],
        ['-9999999999.99', -999_999_999_999n],
    ])('converts %s to cents', (amount, cents) => {
        expect(toMoneyCents(amount)).toBe(cents)
    })

    it('converts signed cents to a monetary number', () => {
        expect(fromMoneyCents(-123n)).toBe(-1.23)
    })
})
