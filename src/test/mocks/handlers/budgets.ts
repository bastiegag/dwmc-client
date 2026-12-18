import { http, HttpResponse } from 'msw'

import {
    createBudget,
    createBudgetSection,
    createSectionWithCategories,
} from '@/test/fixtures/domain'

const API_URL = 'http://localhost:8787'
const TIMESTAMP = '2026-01-01T00:00:00.000Z'

const mockBudget = createBudget({
    id: 'budget-groceries',
    month: '2026-06',
    spent: 150,
    remaining: 350,
    progress: 30,
    isOverBudget: false,
})
const julyBudget = createBudget({
    id: 'budget-groceries-july',
    month: '2026-07',
    spent: 150,
    remaining: 350,
    progress: 30,
    isOverBudget: false,
})
const augustBudget = createBudget({
    id: 'budget-groceries-august',
    month: '2026-08',
    spent: 150,
    remaining: 350,
    progress: 30,
    isOverBudget: false,
})
const budgetSection = createBudgetSection()

export const budgetHandlers = [
    http.get(`${API_URL}/budgets`, ({ request }) => {
        const url = new URL(request.url)
        const params = url.searchParams
        const month = params.get('month')
        const categoryId = params.get('categoryId')
        const data = [mockBudget, julyBudget, augustBudget].filter(
            (budget) =>
                (!month || budget.month === month) &&
                (!categoryId || budget.category.id === categoryId),
        )
        return HttpResponse.json({ data })
    }),

    http.get(`${API_URL}/budget-sections`, ({ request }) => {
        const month = new URL(request.url).searchParams.get('month')
        return HttpResponse.json({
            data: month ? [{ ...budgetSection, month }] : [],
            nextCursor: null,
        })
    }),

    http.post(`${API_URL}/budget-sections`, async ({ request }) => {
        const body = (await request.json()) as { name: string; month: string }
        const created = createBudgetSection({
            id: 'budget-section-created',
            name: body.name,
            month: body.month,
        })
        return HttpResponse.json({ data: created }, { status: 201 })
    }),

    http.patch(`${API_URL}/budget-sections/:id`, async ({ request, params }) => {
        const body = (await request.json()) as { name: string }
        return HttpResponse.json({
            data: { ...budgetSection, id: params.id as string, name: body.name },
        })
    }),

    http.delete(`${API_URL}/budget-sections/:id`, () => new HttpResponse(null, { status: 204 })),

    // Sections with categories used by the budgets UI
    http.get(`${API_URL}/sections`, ({ request }) => {
        const url = new URL(request.url)
        const includeCategories = url.searchParams.get('includeCategories') === 'true'
        if (includeCategories) {
            return HttpResponse.json({ data: [createSectionWithCategories()] })
        }

        return HttpResponse.json({ data: [] })
    }),

    http.post(`${API_URL}/budgets`, async ({ request }) => {
        const body = (await request.json()) as Record<string, unknown>
        const created = {
            id: 'budget-created',
            budgetSectionId: body.budgetSectionId ?? budgetSection.id,
            budgetSection: {
                id: body.budgetSectionId ?? budgetSection.id,
                name: budgetSection.name,
                month: body.month ?? mockBudget.month,
            },
            month: body.month ?? mockBudget.month,
            amount: Number((body as Record<string, unknown>).amount ?? 0),
            spent: 0,
            remaining: Number((body as Record<string, unknown>).amount ?? 0),
            progress: 0,
            isOverBudget: false,
            transactionCount: 0,
            createdAt: TIMESTAMP,
            updatedAt: TIMESTAMP,
            category: body.categoryId === mockBudget.category.id ? mockBudget.category : null,
        }

        return HttpResponse.json({ data: created }, { status: 201 })
    }),

    http.get(`${API_URL}/budgets/:id`, ({ params }) => {
        const id = params.id as string
        if (id === mockBudget.id) return HttpResponse.json({ data: mockBudget })
        return new HttpResponse(null, { status: 404 })
    }),

    http.patch(`${API_URL}/budgets/:id`, async ({ request, params }) => {
        const id = params.id as string
        const body = (await request.json()) as Record<string, unknown>
        const updated = {
            ...mockBudget,
            id,
            budgetSectionId: body.budgetSectionId ?? mockBudget.budgetSectionId,
            budgetSection: mockBudget.budgetSection,
            amount:
                (body as Record<string, unknown>).amount !== undefined
                    ? Number((body as Record<string, unknown>).amount)
                    : mockBudget.amount,
            updatedAt: TIMESTAMP,
        }
        return HttpResponse.json({ data: updated })
    }),

    http.delete(`${API_URL}/budgets/:id`, () => new HttpResponse(null, { status: 204 })),
]
