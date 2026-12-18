import type {
    CreateSectionInput,
    Section,
    SectionWithCategories,
    UpdateSectionInput,
} from '@/features/categories/types'

import { apiClient } from '@/lib/api-client'
import { fetchAllCursorPages } from '@/lib/fetch-all-cursor-pages'

export const getSections = async () => {
    return fetchAllCursorPages<SectionWithCategories>('/sections', {
        includeCategories: 'true',
    })
}

export const createSection = async (input: CreateSectionInput): Promise<Section> => {
    const response = await apiClient<{ data: Section }>('/sections', {
        method: 'POST',
        body: input,
    })

    return response.data
}

export const updateSection = async (id: string, input: UpdateSectionInput): Promise<Section> => {
    const response = await apiClient<{ data: Section }>(`/sections/${id}`, {
        method: 'PATCH',
        body: input,
    })

    return response.data
}

export const deleteSection = async (id: string): Promise<void> => {
    await apiClient<{ data: Section }>(`/sections/${id}`, {
        method: 'DELETE',
    })
}
