import type {
    BudgetSection,
    CreateBudgetSectionPayload,
    UpdateBudgetSectionPayload,
} from '@/features/budgets/types/budget.types'

import { apiClient } from '@/lib/api-client'
import { fetchAllCursorPages } from '@/lib/fetch-all-cursor-pages'

export const getBudgetSections = (month: string): Promise<BudgetSection[]> =>
    fetchAllCursorPages<BudgetSection>('/budget-sections', { month })

export const createBudgetSection = async (
    input: CreateBudgetSectionPayload,
): Promise<BudgetSection> => {
    const response = await apiClient<{ data: BudgetSection }>('/budget-sections', {
        method: 'POST',
        body: input,
    })
    return response.data
}

export const updateBudgetSection = async (
    id: string,
    input: UpdateBudgetSectionPayload,
): Promise<BudgetSection> => {
    const response = await apiClient<{ data: BudgetSection }>(`/budget-sections/${id}`, {
        method: 'PATCH',
        body: input,
    })
    return response.data
}

export const deleteBudgetSection = async (id: string): Promise<void> => {
    await apiClient<{ data: unknown }>(`/budget-sections/${id}`, {
        method: 'DELETE',
    })
}
