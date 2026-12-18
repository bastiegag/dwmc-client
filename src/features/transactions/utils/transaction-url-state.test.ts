import { afterEach, describe, expect, it, vi } from 'vitest'

import {
    buildTransactionSearchParams,
    getActiveTransactionFilterCount,
    getTransactionNavigationSearch,
    getTransactionUrlStateKey,
    normalizeLegacyTransactionSearchParams,
    parseTransactionUrlState,
    toTransactionOverviewRequestParams,
    toTransactionRequestParams,
} from './transaction-url-state'

describe('transaction URL state', () => {
    afterEach(() => {
        vi.useRealTimers()
    })

    it('uses the canonical month URL and falls back for missing or invalid values', () => {
        expect(parseTransactionUrlState(new URLSearchParams('month=2026-11')).month).toBe('2026-11')
        expect(parseTransactionUrlState(new URLSearchParams('month=2026-13')).month).toMatch(
            /^\d{4}-\d{2}$/,
        )
        expect(parseTransactionUrlState(new URLSearchParams()).month).toMatch(/^\d{4}-\d{2}$/)
    })

    it('normalizes legacy weekly, yearly, and custom links to their starting month', () => {
        const weekly = normalizeLegacyTransactionSearchParams(
            new URLSearchParams(
                'period=weekly&week=2026-11-23&search=coffee&page=3&source=dashboard',
            ),
        )
        expect(weekly?.toString()).toBe('search=coffee&source=dashboard&month=2026-11')

        const yearly = normalizeLegacyTransactionSearchParams(
            new URLSearchParams('period=yearly&year=2024'),
        )
        expect(yearly?.toString()).toBe('month=2024-01')

        const custom = normalizeLegacyTransactionSearchParams(
            new URLSearchParams('period=custom&startDate=2024-02-29&endDate=2024-03-05'),
        )
        expect(custom?.toString()).toBe('month=2024-02')
    })

    it('prefers a valid month in legacy URLs and preserves canonical monthly pagination', () => {
        const normalized = normalizeLegacyTransactionSearchParams(
            new URLSearchParams('period=weekly&week=2026-11-23&month=2026-10&page=2'),
        )
        expect(normalized?.toString()).toBe('month=2026-10')

        const monthly = normalizeLegacyTransactionSearchParams(
            new URLSearchParams('period=monthly&month=2026-11&page=2'),
        )
        expect(monthly?.toString()).toBe('month=2026-11&page=2')
    })

    it('falls back to the current month for malformed legacy URLs', () => {
        vi.useFakeTimers()
        vi.setSystemTime(new Date('2026-11-20T12:00:00'))

        expect(
            normalizeLegacyTransactionSearchParams(
                new URLSearchParams('period=custom&startDate=2026-02-30&endDate=2026-03-01'),
            )?.get('month'),
        ).toBe('2026-11')
    })

    it('normalizes valid filters and ignores invalid types and overlong searches', () => {
        expect(
            parseTransactionUrlState(
                new URLSearchParams(
                    `search=${'x'.repeat(121)}&type=NOT_A_TYPE&accountId=%20account-1%20`,
                ),
            ).filters,
        ).toEqual({ search: '', accountId: 'account-1' })
    })

    it.each([
        ['month only', { search: '' }, 0],
        ['type', { search: '', type: 'EXPENSE' }, 1],
        ['account', { search: '', accountId: 'account-1' }, 1],
        ['category', { search: '', categoryId: 'category-1' }, 1],
        ['search', { search: 'market' }, 1],
        ['type and account', { search: '', type: 'EXPENSE', accountId: 'account-1' }, 2],
        [
            'type, category, and search',
            { search: 'market', type: 'EXPENSE', categoryId: 'category-1' },
            3,
        ],
        [
            'all supported filters',
            {
                search: 'market',
                type: 'EXPENSE',
                accountId: 'account-1',
                categoryId: 'category-1',
            },
            4,
        ],
        ['empty search', { search: '' }, 0],
        ['whitespace-only search', { search: ' \t ' }, 0],
    ] as const)('counts active filters independently: %s', (_label, filters, count) => {
        expect(getActiveTransactionFilterCount(filters)).toBe(count)
    })

    it('does not count the month, pagination, unrelated parameters, or invalid types', () => {
        const { filters } = parseTransactionUrlState(
            new URLSearchParams(
                'month=2026-11&page=3&source=dashboard&search=%20%20&type=NOT_A_TYPE',
            ),
        )

        expect(getActiveTransactionFilterCount(filters)).toBe(0)
    })

    it('preserves unrelated URL parameters and writes one canonical month with filters', () => {
        const params = buildTransactionSearchParams(
            new URLSearchParams(
                'month=2026-11&period=weekly&week=2026-11-23&startDate=old&endDate=old&search=old&page=4&source=dashboard',
            ),
            '2026-12',
            { search: ' coffee ', type: 'EXPENSE', accountId: 'account-1' },
        )

        expect(params.toString()).toBe(
            'source=dashboard&month=2026-12&search=coffee&type=EXPENSE&accountId=account-1',
        )
        expect(params.has('period')).toBe(false)
        expect(params.has('week')).toBe(false)
        expect(params.has('startDate')).toBe(false)
        expect(params.has('endDate')).toBe(false)
        expect(params.has('page')).toBe(false)
    })

    it('normalizes legacy URLs when navigating between transaction views', () => {
        expect(
            getTransactionNavigationSearch(
                '?period=weekly&week=2026-11-23&search=coffee&type=EXPENSE&page=4&source=dashboard',
            ),
        ).toBe('?source=dashboard&month=2026-11&search=coffee&type=EXPENSE')
    })

    it('requests transactions by month with normalized filters and pagination', () => {
        expect(
            toTransactionRequestParams(
                '2026-11',
                { search: '', type: 'EXPENSE', accountId: ' account-1 ' },
                2,
            ),
        ).toEqual({
            month: '2026-11',
            search: '',
            type: 'EXPENSE',
            accountId: 'account-1',
            page: 2,
        })
    })

    it('requests monthly overview with normalized filters and no pagination', () => {
        expect(
            toTransactionOverviewRequestParams('2026-11', {
                search: ' market ',
                type: 'EXPENSE',
                accountId: ' account-1 ',
                categoryId: ' category-1 ',
            }),
        ).toEqual({
            month: '2026-11',
            search: 'market',
            type: 'EXPENSE',
            accountId: 'account-1',
            categoryId: 'category-1',
        })
    })

    it('builds a stable key from a month and its normalized filters', () => {
        expect(getTransactionUrlStateKey('2026-11', { search: ' market ', type: 'EXPENSE' })).toBe(
            getTransactionUrlStateKey('2026-11', { search: 'market', type: 'EXPENSE' }),
        )
    })
})
