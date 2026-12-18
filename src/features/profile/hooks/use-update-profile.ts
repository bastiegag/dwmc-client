import { useMutation, useQueryClient } from '@tanstack/react-query'

import { updateProfile } from '../api/profile.api'
import type { UpdateProfilePayload } from '../types/profile.types'
import { profileQueryKey } from './use-profile'

export const useUpdateProfile = () => {
    const queryClient = useQueryClient()

    return useMutation({
        mutationFn: (input: UpdateProfilePayload) => updateProfile(input),
        onMutate: async () => {
            await queryClient.cancelQueries({ queryKey: profileQueryKey })
        },
        onSuccess: async (profile) => {
            await queryClient.cancelQueries({ queryKey: profileQueryKey })
            queryClient.setQueryData(profileQueryKey, profile)
        },
    })
}
