import type {
    Account,
    CreateAccountPayload,
    UpdateAccountPayload,
} from '@/features/accounts/types/account.types'

import { apiClient } from '@/lib/api-client'

export const getAccounts = async (): Promise<Account[]> => {
    const response = await apiClient<{ data: Account[] }>('/accounts')
    return response.data
}

export const getAccount = async (id: string): Promise<Account> => {
    const response = await apiClient<{ data: Account }>(`/accounts/${id}`)
    return response.data
}

export const createAccount = async (input: CreateAccountPayload): Promise<Account> => {
    const response = await apiClient<{ data: Account }>('/accounts', {
        method: 'POST',
        body: input,
    })
    return response.data
}

export const updateAccount = async (id: string, input: UpdateAccountPayload): Promise<Account> => {
    const response = await apiClient<{ data: Account }>(`/accounts/${id}`, {
        method: 'PATCH',
        body: input,
    })
    return response.data
}

export const deleteAccount = async (id: string): Promise<void> => {
    await apiClient<{ data: Account }>(`/accounts/${id}`, {
        method: 'DELETE',
    })
}
