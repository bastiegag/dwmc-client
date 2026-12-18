import { useEffect, useRef } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'

import { toast } from 'sonner'

import { FormError, SelectField, TextField } from '@/components/form'
import { Button } from '@/components/ui'

import { getErrorMessage } from '@/shared/errors'

import { useUpdateProfile } from '../hooks'
import { profileFormSchema, type ProfileFormValues } from '../schemas/profile.schema'
import { supportedCurrencies, type UserProfile } from '../types/profile.types'

interface ProfileFormProps {
    profile: UserProfile
}

const getProfileFormValues = (profile: UserProfile): ProfileFormValues => ({
    firstName: profile.firstName ?? '',
    lastName: profile.lastName ?? '',
    displayName: profile.displayName ?? '',
    preferredCurrency: profile.preferredCurrency,
})

export const ProfileForm = ({ profile }: ProfileFormProps) => {
    const updateProfile = useUpdateProfile()
    const profileIdentity = `${profile.authUserId}:${profile.id}`
    const previousProfileIdentity = useRef(profileIdentity)
    const {
        register,
        control,
        handleSubmit,
        reset,
        formState: { errors, dirtyFields, isSubmitting },
    } = useForm<ProfileFormValues>({
        resolver: zodResolver(profileFormSchema),
        mode: 'onBlur',
        defaultValues: getProfileFormValues(profile),
    })
    const dirtyFieldsRef = useRef(dirtyFields)

    useEffect(() => {
        dirtyFieldsRef.current = dirtyFields
    }, [dirtyFields])

    useEffect(() => {
        const values = getProfileFormValues(profile)
        const profileChanged = previousProfileIdentity.current !== profileIdentity
        previousProfileIdentity.current = profileIdentity

        if (profileChanged) {
            reset(values)
            return
        }

        reset(values, {
            keepDirtyValues: Object.keys(dirtyFieldsRef.current).length > 0,
        })
    }, [profile, profileIdentity, reset])

    const isFormBusy = updateProfile.isPending || isSubmitting

    const onSubmit = async (values: ProfileFormValues) => {
        try {
            const updatedProfile = await updateProfile.mutateAsync({
                firstName: values.firstName.trim() || null,
                lastName: values.lastName.trim() || null,
                displayName: values.displayName.trim() || null,
                preferredCurrency: values.preferredCurrency,
            })
            reset(getProfileFormValues(updatedProfile))
            toast.success('Profile saved.')
        } catch {
            // React Query stores the mutation error and the form renders it below.
        }
    }

    return (
        <form onSubmit={handleSubmit(onSubmit)} noValidate className="max-w-3xl space-y-6">
            <fieldset disabled={isFormBusy} className="min-w-0 space-y-6 border-0 p-0">
                <section aria-labelledby="personal-information-heading" className="space-y-4">
                    <div>
                        <h2 id="personal-information-heading" className="text-lg font-semibold">
                            Personal information
                        </h2>
                        <p className="text-sm text-muted-foreground">
                            Choose how your name appears in the application.
                        </p>
                    </div>
                    <div className="grid gap-4 sm:grid-cols-2">
                        <TextField
                            id="firstName"
                            label="First name"
                            autoComplete="given-name"
                            disabled={isFormBusy}
                            error={errors.firstName?.message}
                            {...register('firstName')}
                        />
                        <TextField
                            id="lastName"
                            label="Last name"
                            autoComplete="family-name"
                            disabled={isFormBusy}
                            error={errors.lastName?.message}
                            {...register('lastName')}
                        />
                    </div>
                    <TextField
                        id="displayName"
                        label="Display name"
                        autoComplete="nickname"
                        disabled={isFormBusy}
                        error={errors.displayName?.message}
                        {...register('displayName')}
                    />
                </section>

                <hr className="border-border" aria-hidden="true" />

                <section aria-labelledby="preferences-heading" className="space-y-4">
                    <div>
                        <h2 id="preferences-heading" className="text-lg font-semibold">
                            Preferences
                        </h2>
                        <p className="text-sm text-muted-foreground">
                            Changing your preferred currency does not convert stored financial
                            amounts.
                        </p>
                    </div>
                    <Controller
                        name="preferredCurrency"
                        control={control}
                        render={({ field, fieldState }) => (
                            <SelectField
                                id="preferredCurrency"
                                label="Preferred currency"
                                options={supportedCurrencies.map((currency) => ({
                                    value: currency,
                                    label: currency,
                                }))}
                                value={field.value}
                                onValueChange={field.onChange}
                                onBlur={field.onBlur}
                                ref={field.ref}
                                disabled={isFormBusy}
                                error={fieldState.error?.message}
                                placeholder="Select a currency"
                            />
                        )}
                    />
                </section>

                <Button
                    type="submit"
                    className="w-full sm:w-auto"
                    isLoading={isFormBusy}
                    loadingText="Saving..."
                >
                    Save changes
                </Button>
            </fieldset>
            <FormError
                message={
                    updateProfile.error
                        ? getErrorMessage(
                              updateProfile.error,
                              'Unable to save your profile. Please try again.',
                          )
                        : undefined
                }
            />
        </form>
    )
}
