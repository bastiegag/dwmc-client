import { http, HttpResponse } from 'msw'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { createBudgetSection as makeBudgetSection } from '@/test/fixtures/domain'
import { server } from '@/test/mocks/server'

import {
    createBudgetSection,
    deleteBudgetSection,
    getBudgetSections,
    updateBudgetSection,
} from './budget-sections.api'

describe('budget sections API', () => {
    beforeEach(() => {
        vi.stubEnv('VITE_API_URL', 'http://localhost:8787')
    })

    it('retrieves every cursor page for the requested month', async () => {
        const requests: URL[] = []
        server.use(
            http.get('http://localhost:8787/budget-sections', ({ request }) => {
                const url = new URL(request.url)
                requests.push(url)
                if (!url.searchParams.has('cursor')) {
                    return HttpResponse.json({
                        data: [makeBudgetSection({ id: 'section-1' })],
                        nextCursor: 'section-1',
                    })
                }
                return HttpResponse.json({
                    data: [makeBudgetSection({ id: 'section-2', name: 'Transport' })],
                    nextCursor: null,
                })
            }),
        )

        const sections = await getBudgetSections('2026-06')

        expect(sections.map((section) => section.id)).toEqual(['section-1', 'section-2'])
        expect(requests.map((url) => url.searchParams.get('month'))).toEqual(['2026-06', '2026-06'])
        expect(requests[1].searchParams.get('cursor')).toBe('section-1')
    })

    it('sends the create, rename, and delete contracts', async () => {
        const requests: Array<{ method: string; path: string; body?: unknown }> = []
        server.use(
            http.post('http://localhost:8787/budget-sections', async ({ request }) => {
                requests.push({
                    method: request.method,
                    path: new URL(request.url).pathname,
                    body: await request.json(),
                })
                return HttpResponse.json(
                    { data: makeBudgetSection({ name: 'Utilities' }) },
                    { status: 201 },
                )
            }),
            http.patch('http://localhost:8787/budget-sections/:id', async ({ request }) => {
                requests.push({
                    method: request.method,
                    path: new URL(request.url).pathname,
                    body: await request.json(),
                })
                return HttpResponse.json({
                    data: makeBudgetSection({ name: 'Bills' }),
                })
            }),
            http.delete('http://localhost:8787/budget-sections/:id', ({ request }) => {
                requests.push({
                    method: request.method,
                    path: new URL(request.url).pathname,
                })
                return new HttpResponse(null, { status: 204 })
            }),
        )

        await createBudgetSection({ name: 'Utilities', month: '2026-06' })
        await updateBudgetSection('budget-section-1', { name: 'Bills' })
        await deleteBudgetSection('budget-section-1')

        expect(requests).toEqual([
            {
                method: 'POST',
                path: '/budget-sections',
                body: { name: 'Utilities', month: '2026-06' },
            },
            {
                method: 'PATCH',
                path: '/budget-sections/budget-section-1',
                body: { name: 'Bills' },
            },
            {
                method: 'DELETE',
                path: '/budget-sections/budget-section-1',
            },
        ])
    })
})
