import type {
    Budget,
    CreateBudgetPayload,
    GetBudgetsParams,
    UpdateBudgetPayload,
} from '@/features/budgets/types/budget.types'

import { apiClient } from '@/lib/api-client'

const buildQuery = (params?: GetBudgetsParams) => {
    if (!params) return ''
    const qs = new URLSearchParams()
    if (params.month) qs.set('month', params.month)
    if (params.categoryId) qs.set('categoryId', params.categoryId)
    const s = qs.toString()
    return s ? `?${s}` : ''
}

export const getBudgets = async (params?: GetBudgetsParams): Promise<Budget[]> => {
    const response = await apiClient<{ data: Budget[] }>(`/budgets${buildQuery(params)}`)
    return response.data
}

export const getBudget = async (id: string): Promise<Budget> => {
    const response = await apiClient<{ data: Budget }>(`/budgets/${id}`)
    return response.data
}

export const createBudget = async (input: CreateBudgetPayload): Promise<Budget> => {
    const response = await apiClient<{ data: Budget }>(`/budgets`, {
        method: 'POST',
        body: input,
    })
    return response.data
}

export const updateBudget = async (id: string, input: UpdateBudgetPayload): Promise<Budget> => {
    const response = await apiClient<{ data: Budget }>(`/budgets/${id}`, {
        method: 'PATCH',
        body: input,
    })
    return response.data
}

export const deleteBudget = async (id: string): Promise<void> => {
    await apiClient<{ data: unknown }>(`/budgets/${id}`, {
        method: 'DELETE',
    })
}
