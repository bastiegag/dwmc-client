import { useQuery } from '@tanstack/react-query'

import { getAccount, getAccounts } from '@/features/accounts/api/accounts.api'

export const accountQueryKeys = {
    all: ['accounts'] as const,
    lists: () => [...accountQueryKeys.all, 'list'] as const,
    list: () => accountQueryKeys.lists(),
    detail: (id: string) => [...accountQueryKeys.all, 'detail', id] as const,
}

type AccountQueryOptions = {
    enabled?: boolean
}

export const useAccounts = ({ enabled = true }: AccountQueryOptions = {}) => {
    return useQuery({
        queryKey: accountQueryKeys.list(),
        queryFn: getAccounts,
        enabled,
    })
}

export const useAccount = (id: string | undefined, enabled = true) => {
    return useQuery({
        queryKey: accountQueryKeys.detail(id ?? ''),
        queryFn: () => getAccount(id ?? ''),
        enabled: Boolean(id) && enabled,
    })
}
