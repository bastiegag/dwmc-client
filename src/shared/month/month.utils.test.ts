import { afterEach, describe, expect, it, vi } from 'vitest'

import {
    addMonths,
    formatMonthLabel,
    getCurrentMonth,
    getMonthRange,
    isValidMonth,
} from '@/shared/month'

describe('month utilities', () => {
    afterEach(() => {
        vi.useRealTimers()
    })

    it('returns the current UTC month', () => {
        vi.useFakeTimers()
        vi.setSystemTime(new Date('2026-08-10T23:30:00.000Z'))

        expect(getCurrentMonth()).toBe('2026-08')
    })

    it.each([
        ['2026-01', true],
        ['2026-12', true],
        ['2026-6', false],
        ['2026-00', false],
        ['2026-13', false],
        ['abc', false],
        ['', false],
        [undefined, false],
    ])('validates %s as %s', (value, expected) => {
        expect(isValidMonth(value)).toBe(expected)
    })

    it('formats the requested month without a timezone shift', () => {
        expect(formatMonthLabel('2026-01', 'en-US')).toBe('January 2026')
    })

    it('capitalizes localized month names without changing their locale', () => {
        expect(formatMonthLabel('2026-12', 'fr-CA')).toBe('Décembre 2026')
        expect(formatMonthLabel('2027-01', 'fr-CA')).toBe('Janvier 2027')
        expect(formatMonthLabel('2026-12', 'en-US')).toBe('December 2026')
    })

    it.each([
        ['2024-02', { startDate: '2024-02-01', endDate: '2024-02-29' }],
        ['2026-11', { startDate: '2026-11-01', endDate: '2026-11-30' }],
    ])('returns inclusive date bounds for %s', (month, range) => {
        expect(getMonthRange(month)).toEqual(range)
    })

    it('rejects invalid month ranges', () => {
        expect(() => getMonthRange('2026-13')).toThrow(RangeError)
    })

    it.each([
        ['2026-01', -1, '2025-12'],
        ['2026-12', 1, '2027-01'],
        ['2026-01', 12, '2027-01'],
        ['2027-01', -13, '2025-12'],
    ])('adds months across year boundaries: %s %+d -> %s', (month, delta, expected) => {
        expect(addMonths(month, delta)).toBe(expected)
    })
})
