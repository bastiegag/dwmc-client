import { useEffect } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'

import {
    FormDeleteButton,
    FormError,
    IconPickerField,
    SelectField,
    TextField,
} from '@/components/form'
import { Button, DrawerBody, DrawerFooter } from '@/components/ui'

import {
    categoryFormSchema,
    type CategoryFormSubmitValues,
    type CategoryFormValues,
} from '@/features/categories/schemas'
import type { SectionWithCategories } from '@/features/categories/types'

type CategoryFormProps = {
    sections: SectionWithCategories[]
    initialValues?: CategoryFormValues
    isSystem?: boolean
    submitLabel: string
    isPending?: boolean
    isDeletePending?: boolean
    errorMessage?: string | null
    onSubmit: (values: CategoryFormSubmitValues) => Promise<void> | void
    onDelete?: () => Promise<void> | void
}

const defaultValues: CategoryFormValues = {
    name: '',
    icon: 'shopping-cart',
    sectionId: '',
}

export const CategoryForm = ({
    sections,
    initialValues,
    isSystem = false,
    submitLabel,
    isPending = false,
    isDeletePending = false,
    errorMessage,
    onSubmit,
    onDelete,
}: CategoryFormProps) => {
    const {
        register,
        handleSubmit,
        control,
        formState: { errors, isSubmitting },
        reset,
    } = useForm<CategoryFormValues>({
        resolver: zodResolver(categoryFormSchema),
        mode: 'onBlur',
        defaultValues: initialValues ?? defaultValues,
    })

    useEffect(() => {
        reset(initialValues ?? defaultValues)
    }, [initialValues, reset])

    const isBusy = isPending || isSubmitting || isDeletePending

    return (
        <form
            className="flex min-h-0 flex-1 flex-col"
            onSubmit={handleSubmit(async (values) => await onSubmit(values))}
            noValidate
        >
            <fieldset
                disabled={isBusy}
                className="flex min-h-0 min-w-0 flex-1 flex-col border-0 p-0"
            >
                <DrawerBody className="space-y-4 py-4">
                    <TextField
                        id="category-name"
                        label="Category name"
                        placeholder="Groceries"
                        required
                        maxLength={80}
                        {...register('name')}
                        error={errors.name?.message}
                    />

                    <Controller
                        name="icon"
                        control={control}
                        render={({ field, fieldState }) => (
                            <IconPickerField
                                id="category-icon"
                                label="Icon"
                                required
                                value={field.value}
                                onValueChange={field.onChange}
                                onBlur={field.onBlur}
                                ref={field.ref}
                                disabled={isBusy}
                                error={fieldState.error?.message}
                            />
                        )}
                    />

                    <Controller
                        name="sectionId"
                        control={control}
                        render={({ field, fieldState }) => {
                            const selectedSection = sections.find(
                                (section) => section.id === field.value,
                            )

                            return (
                                <SelectField
                                    id="category-section"
                                    label="Section"
                                    name={field.name}
                                    required
                                    value={field.value || null}
                                    onValueChange={(value) => field.onChange(value ?? '')}
                                    onBlur={field.onBlur}
                                    ref={field.ref}
                                    disabled={isBusy || isSystem || sections.length === 0}
                                    error={fieldState.error?.message}
                                    description={
                                        sections.length === 0
                                            ? 'No sections are available. Create a section before adding a category.'
                                            : undefined
                                    }
                                    placeholder="Select a section"
                                    valueLabel={selectedSection?.name}
                                    options={sections.map((section) => ({
                                        value: section.id,
                                        label: section.name,
                                    }))}
                                />
                            )
                        }}
                    />
                </DrawerBody>
                <DrawerFooter className="mt-0 pt-3">
                    <FormError message={errorMessage} />
                    {onDelete ? (
                        <div className="flex w-full items-center gap-3">
                            <FormDeleteButton
                                label="Delete category"
                                disabled={isBusy}
                                isLoading={isDeletePending}
                                loadingText="Deleting..."
                                onClick={onDelete}
                            />
                            <Button
                                type="submit"
                                className="min-w-0 flex-1"
                                isLoading={isBusy}
                                loadingText="Saving..."
                            >
                                {submitLabel}
                            </Button>
                        </div>
                    ) : (
                        <Button
                            type="submit"
                            className="w-full"
                            isLoading={isBusy}
                            loadingText="Saving..."
                        >
                            {submitLabel}
                        </Button>
                    )}
                </DrawerFooter>
            </fieldset>
        </form>
    )
}
