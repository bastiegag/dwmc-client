import type {
    GetMonthlySummaryParams,
    MonthlySummary,
} from '@/features/dashboard/types/summary.types'

import { apiClient } from '@/lib/api-client'

const buildQuery = (params?: GetMonthlySummaryParams) => {
    if (!params) return ''
    const qs = new URLSearchParams()
    if (params.month) qs.set('month', params.month)
    if (typeof params.recentLimit === 'number') qs.set('recentLimit', String(params.recentLimit))
    const s = qs.toString()
    return s ? `?${s}` : ''
}

export const getMonthlySummary = async (
    params?: GetMonthlySummaryParams,
): Promise<MonthlySummary> => {
    const response = await apiClient<{ data: MonthlySummary }>(
        `/summary/monthly${buildQuery(params)}`,
    )
    return response.data
}
