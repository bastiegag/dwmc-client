import { beforeEach, describe, expect, it, vi } from 'vitest'

import { getCategories } from '@/features/categories/api/categories.api'
import { getSections } from '@/features/categories/api/sections.api'

import { fetchAllCursorPages } from '@/lib/fetch-all-cursor-pages'

const apiClientMock = vi.hoisted(() => vi.fn())

vi.mock('@/lib/api-client', () => ({
    apiClient: apiClientMock,
}))

describe('category API pagination', () => {
    beforeEach(() => {
        apiClientMock.mockReset()
    })

    it('fetches and concatenates every cursor page', async () => {
        apiClientMock
            .mockResolvedValueOnce({ data: [{ id: 'one' }], nextCursor: 'cursor-1' })
            .mockResolvedValueOnce({ data: [{ id: 'two' }], nextCursor: null })

        await expect(fetchAllCursorPages<{ id: string }>('/categories')).resolves.toEqual([
            { id: 'one' },
            { id: 'two' },
        ])

        expect(apiClientMock).toHaveBeenNthCalledWith(1, '/categories')
        expect(apiClientMock).toHaveBeenNthCalledWith(2, '/categories?cursor=cursor-1')
    })

    it('stops after an empty final page', async () => {
        apiClientMock.mockResolvedValueOnce({ data: [], nextCursor: null })

        await expect(fetchAllCursorPages('/categories')).resolves.toEqual([])
        expect(apiClientMock).toHaveBeenCalledTimes(1)
    })

    it('requests Sections with nested Categories', async () => {
        apiClientMock.mockResolvedValueOnce({ data: [], nextCursor: null })

        await expect(getSections()).resolves.toEqual([])
        expect(apiClientMock).toHaveBeenCalledWith('/sections?includeCategories=true')
    })

    it('requests Categories without unsupported filters', async () => {
        apiClientMock.mockResolvedValueOnce({ data: [], nextCursor: null })

        await expect(getCategories()).resolves.toEqual([])
        expect(apiClientMock).toHaveBeenCalledWith('/categories')
    })
})
