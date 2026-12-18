import type {
    Category,
    CreateCategoryInput,
    UpdateCategoryInput,
} from '@/features/categories/types'

import { apiClient } from '@/lib/api-client'
import { fetchAllCursorPages } from '@/lib/fetch-all-cursor-pages'

export const getCategories = async () => {
    return fetchAllCursorPages<Category>('/categories')
}

export const createCategory = async (input: CreateCategoryInput): Promise<Category> => {
    const response = await apiClient<{ data: Category }>('/categories', {
        method: 'POST',
        body: input,
    })

    return response.data
}

export const updateCategory = async (id: string, input: UpdateCategoryInput): Promise<Category> => {
    const response = await apiClient<{ data: Category }>(`/categories/${id}`, {
        method: 'PATCH',
        body: input,
    })

    return response.data
}

export const deleteCategory = async (id: string): Promise<void> => {
    await apiClient<{ data: Category }>(`/categories/${id}`, {
        method: 'DELETE',
    })
}
