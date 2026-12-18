import { useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'

import { FormDeleteButton, TextField } from '@/components/form'
import { FormError } from '@/components/form/FormError'
import { Button, DrawerBody, DrawerFooter } from '@/components/ui'

import {
    type BudgetSectionFormInput,
    budgetSectionFormSchema,
    type BudgetSectionFormValues,
} from '@/features/budgets/schemas/budget.schema'

import { formatMonthLabel } from '@/shared/month'

type Props = {
    initialValues: BudgetSectionFormInput
    mode: 'create' | 'edit'
    isPending?: boolean
    isDeletePending?: boolean
    errorMessage?: string | null
    canDelete?: boolean
    onCancel: () => void
    onDelete?: () => void
    onSubmit: (values: BudgetSectionFormValues) => Promise<void> | void
}

export const BudgetSectionForm = ({
    initialValues,
    mode,
    isPending = false,
    isDeletePending = false,
    errorMessage,
    canDelete = false,
    onCancel,
    onDelete,
    onSubmit,
}: Props) => {
    const {
        register,
        handleSubmit,
        reset,
        formState: { errors, isSubmitting },
    } = useForm<BudgetSectionFormInput, unknown, BudgetSectionFormValues>({
        resolver: zodResolver(budgetSectionFormSchema),
        mode: 'onBlur',
        defaultValues: initialValues,
    })

    useEffect(() => {
        reset(initialValues)
    }, [initialValues, reset])

    const disabled = isPending || isSubmitting || isDeletePending

    return (
        <form
            className="flex min-h-0 flex-1 flex-col"
            onSubmit={handleSubmit(async (values) => await onSubmit(values))}
            noValidate
        >
            <fieldset
                disabled={disabled}
                className="flex min-h-0 min-w-0 flex-1 flex-col border-0 p-0"
            >
                <DrawerBody className="space-y-4 py-4">
                    <TextField
                        id="budget-section-name"
                        label="Section name"
                        required
                        maxLength={80}
                        {...register('name')}
                        error={errors.name?.message}
                    />
                    <div className="flex items-center justify-between gap-3 text-sm">
                        <span className="text-muted-foreground">Budget month</span>
                        <span className="font-medium tabular-nums">
                            {formatMonthLabel(initialValues.month)}
                        </span>
                    </div>
                </DrawerBody>
                <DrawerFooter className="mt-0">
                    <FormError message={errorMessage} />
                    {mode === 'edit' && canDelete && onDelete ? (
                        <div className="flex w-full items-center gap-3">
                            <FormDeleteButton
                                label="Delete budget section"
                                disabled={disabled}
                                isLoading={isDeletePending}
                                loadingText="Deleting..."
                                onClick={onDelete}
                            />
                            <Button
                                type="submit"
                                className="min-w-0 flex-1"
                                isLoading={isPending || isSubmitting}
                            >
                                Save section
                            </Button>
                        </div>
                    ) : (
                        <Button
                            type="submit"
                            className="w-full"
                            isLoading={isPending || isSubmitting}
                        >
                            {mode === 'create' ? 'Create section' : 'Save section'}
                        </Button>
                    )}
                    <Button
                        type="button"
                        variant="outlined"
                        className="w-full"
                        disabled={disabled}
                        onClick={onCancel}
                    >
                        Cancel
                    </Button>
                </DrawerFooter>
            </fieldset>
        </form>
    )
}
