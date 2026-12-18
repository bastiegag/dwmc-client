import { http, HttpResponse } from 'msw'

import type {
    Account,
    CreateAccountPayload,
    UpdateAccountPayload,
} from '@/features/accounts/types/account.types'

const API_URL = 'http://localhost:8787'
const TIMESTAMP = '2026-01-01T00:00:00.000Z'

const accounts: Account[] = [
    {
        id: 'account-default',
        name: 'Main account',
        isSystem: true,
        currentBalance: 0,
        goal: null,
        color: 'primary',
        icon: 'wallet',
        createdAt: TIMESTAMP,
        updatedAt: TIMESTAMP,
    },
    {
        id: 'account-checking',
        name: 'Checking',
        isSystem: false,
        currentBalance: 1000,
        goal: null,
        color: 'primary',
        icon: 'wallet',
        createdAt: TIMESTAMP,
        updatedAt: TIMESTAMP,
    },
    {
        id: 'account-secondary',
        name: 'Secondary account',
        isSystem: false,
        currentBalance: 500,
        goal: null,
        color: 'secondary',
        icon: 'wallet',
        createdAt: TIMESTAMP,
        updatedAt: TIMESTAMP,
    },
]

export const accountHandlers = [
    http.get(`${API_URL}/accounts`, () => HttpResponse.json({ data: accounts })),

    http.get(`${API_URL}/accounts/:id`, ({ params }) => {
        const account = accounts.find(({ id }) => id === params.id)
        return HttpResponse.json({
            data: account ?? {
                id: params.id,
                name: `Account ${params.id}`,
                isSystem: false,
                currentBalance: 1000,
                goal: null,
                color: 'primary',
                icon: 'wallet',
                createdAt: TIMESTAMP,
                updatedAt: TIMESTAMP,
            },
        })
    }),

    http.post(`${API_URL}/accounts`, async ({ request }) => {
        const body = (await request.json()) as CreateAccountPayload
        const created: Account = {
            id: 'account-1',
            name: body.name,
            isSystem: false,
            currentBalance: body.currentBalance ?? 0,
            goal: body.goal ?? null,
            color: body.color,
            icon: body.icon,
            createdAt: TIMESTAMP,
            updatedAt: TIMESTAMP,
        }

        return HttpResponse.json({ data: created }, { status: 201 })
    }),

    http.patch(`${API_URL}/accounts/:id`, async ({ request, params }) => {
        const id = params.id as string
        const body = (await request.json()) as UpdateAccountPayload
        const existing: Account = accounts.find((account) => account.id === id) ?? {
            id,
            name: `Account ${id}`,
            isSystem: false,
            currentBalance: 0,
            goal: null,
            color: 'primary',
            icon: 'wallet',
            createdAt: TIMESTAMP,
            updatedAt: TIMESTAMP,
        }
        const updated: Account = {
            ...existing,
            name: body.name ?? existing.name,
            currentBalance:
                body.currentBalance === undefined ? existing.currentBalance : body.currentBalance,
            goal: body.goal === undefined ? existing.goal : body.goal,
            color: body.color ?? existing.color,
            icon: body.icon ?? existing.icon,
            updatedAt: TIMESTAMP,
        }
        const index = accounts.findIndex((account) => account.id === id)
        if (index >= 0) accounts[index] = updated
        else accounts.push(updated)

        return HttpResponse.json({ data: updated })
    }),

    http.delete(`${API_URL}/accounts/:id`, ({ params }) => {
        const index = accounts.findIndex((account) => account.id === params.id)
        if (index >= 0 && accounts[index]?.isSystem) {
            return HttpResponse.json(
                {
                    error: {
                        code: 'CONFLICT',
                        message: 'The default account cannot be deleted.',
                    },
                },
                { status: 409 },
            )
        }
        if (index >= 0) accounts.splice(index, 1)
        return new HttpResponse(null, { status: 204 })
    }),
]
