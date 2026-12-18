import { useEffect } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'

import {
    ColorPickerField,
    CurrencyInput,
    FormDeleteButton,
    FormError,
    IconPickerField,
    TextField,
} from '@/components/form'
import { Button, DrawerBody, DrawerFooter } from '@/components/ui'

import {
    type AccountFormInput,
    accountFormSchema,
    type AccountFormSubmission,
    type AccountFormValues,
} from '@/features/accounts/schemas/account.schema'

import { MAX_MONEY_AMOUNT } from '@/shared/money'

type AccountFormProps = {
    initialValues?: AccountFormValues
    submitLabel: string
    isSystem?: boolean
    isPending?: boolean
    isDeletePending?: boolean
    deleteDisabledReason?: string | null
    onRetryDeleteCheck?: () => void
    errorMessage?: string | null
    onDelete?: () => void
    onSubmit: (values: AccountFormSubmission) => Promise<void> | void
}

const defaultValues: AccountFormValues = {
    name: '',
    currentBalance: 0,
    goal: null,
    color: 'primary',
    icon: 'wallet',
}

export const AccountForm = ({
    initialValues,
    submitLabel,
    isSystem = false,
    isPending = false,
    isDeletePending = false,
    deleteDisabledReason,
    onRetryDeleteCheck,
    errorMessage,
    onDelete,
    onSubmit,
}: AccountFormProps) => {
    const {
        register,
        handleSubmit,
        control,
        reset,
        formState: { errors, isSubmitting, dirtyFields },
    } = useForm<AccountFormInput, unknown, AccountFormValues>({
        resolver: zodResolver(accountFormSchema),
        mode: 'onBlur',
        defaultValues: initialValues ?? defaultValues,
    })

    const isFormBusy = isPending || isSubmitting || isDeletePending

    useEffect(() => {
        reset(initialValues ?? defaultValues, { keepDirtyValues: true })
    }, [initialValues, reset])

    return (
        <form
            className="flex min-h-0 flex-1 flex-col"
            onSubmit={handleSubmit(async (values) => {
                if (initialValues && !dirtyFields.currentBalance) {
                    await onSubmit({
                        name: values.name,
                        goal: values.goal,
                        color: values.color,
                        icon: values.icon,
                    })
                    return
                }

                await onSubmit(values)
            })}
            noValidate
        >
            <DrawerBody className="space-y-4 py-4">
                {isSystem ? (
                    <p className="text-sm text-muted-foreground" role="note">
                        This is your default account. It can be edited but cannot be deleted.
                    </p>
                ) : null}
                <TextField
                    id="account-name"
                    label="Account name"
                    placeholder="Checking"
                    required
                    {...register('name')}
                    error={errors.name?.message}
                />

                <Controller
                    name="currentBalance"
                    control={control}
                    render={({ field, fieldState }) => (
                        <CurrencyInput
                            id="current-balance"
                            name={field.name}
                            ref={field.ref}
                            value={field.value === null ? null : String(field.value)}
                            onValueChange={field.onChange}
                            onBlur={field.onBlur}
                            label="Current balance"
                            currency="CAD"
                            locale="fr-CA"
                            allowNegative
                            min={`-${MAX_MONEY_AMOUNT}`}
                            max={MAX_MONEY_AMOUNT}
                            error={fieldState.error?.message}
                        />
                    )}
                />

                <Controller
                    name="goal"
                    control={control}
                    render={({ field, fieldState }) => (
                        <CurrencyInput
                            id="goal"
                            name={field.name}
                            ref={field.ref}
                            value={
                                field.value === null || field.value === undefined
                                    ? null
                                    : String(field.value)
                            }
                            onValueChange={field.onChange}
                            onBlur={field.onBlur}
                            label="Savings goal (optional)"
                            currency="CAD"
                            locale="fr-CA"
                            min="0.01"
                            max={MAX_MONEY_AMOUNT}
                            error={fieldState.error?.message}
                        />
                    )}
                />

                <Controller
                    name="icon"
                    control={control}
                    render={({ field, fieldState }) => (
                        <IconPickerField
                            id="account-icon"
                            label="Icon"
                            required
                            value={field.value}
                            onValueChange={field.onChange}
                            onBlur={field.onBlur}
                            ref={field.ref}
                            disabled={isFormBusy}
                            error={fieldState.error?.message}
                        />
                    )}
                />

                <Controller
                    name="color"
                    control={control}
                    render={({ field, fieldState }) => (
                        <ColorPickerField
                            id="account-color"
                            label="Color"
                            required
                            value={field.value}
                            onValueChange={field.onChange}
                            onBlur={field.onBlur}
                            ref={field.ref}
                            disabled={isFormBusy}
                            error={fieldState.error?.message}
                        />
                    )}
                />

                <FormError message={errorMessage} />
            </DrawerBody>
            <DrawerFooter className="mt-0 pt-3">
                {onDelete ? (
                    <div className="w-full space-y-3">
                        {deleteDisabledReason ? (
                            <p className="text-sm text-muted-foreground" role="status">
                                {deleteDisabledReason}
                            </p>
                        ) : null}
                        {onRetryDeleteCheck ? (
                            <Button
                                type="button"
                                variant="link"
                                className="w-full"
                                disabled={isFormBusy}
                                onClick={onRetryDeleteCheck}
                            >
                                Retry balance check
                            </Button>
                        ) : null}
                        <div className="flex items-center gap-3">
                            <FormDeleteButton
                                label="Delete account"
                                disabled={isFormBusy || Boolean(deleteDisabledReason)}
                                isLoading={isDeletePending}
                                loadingText="Deleting..."
                                onClick={onDelete}
                            />
                            <Button
                                type="submit"
                                className="min-w-0 flex-1"
                                isLoading={isPending || isSubmitting}
                                disabled={isDeletePending}
                                loadingText="Saving..."
                            >
                                {submitLabel}
                            </Button>
                        </div>
                    </div>
                ) : (
                    <Button
                        type="submit"
                        className="w-full"
                        isLoading={isPending || isSubmitting}
                        disabled={isDeletePending}
                        loadingText="Saving..."
                    >
                        {submitLabel}
                    </Button>
                )}
            </DrawerFooter>
        </form>
    )
}

export default AccountForm
