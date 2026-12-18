import { type ReactNode, useEffect, useMemo } from 'react'
import { Controller, useForm, useWatch } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'

import {
    AccountSelectionField,
    CategorySelectionField,
    CurrencyInput,
    DateNavigatorField,
    FieldError,
    FieldLegend,
    Fieldset,
    FormDeleteButton,
    FormError,
    TextareaField,
    TextField,
} from '@/components/form'
import { Button, DrawerBody, DrawerFooter, RadioGroup, RadioGroupItem } from '@/components/ui'

import type { Account } from '@/features/accounts/types'
import type { SectionWithCategories } from '@/features/categories/types'
import {
    createTransactionFormSchema,
    defaultTransactionFormValues,
    type TransactionAccountField,
    type TransactionFormInput,
    type TransactionFormValues,
} from '@/features/transactions/schemas/transaction.schema'

import { formatLocalDate, isValidDateOnly, parseDateOnly } from '@/shared/date/date.utils'
import { MAX_MONEY_AMOUNT } from '@/shared/money'

type TransactionFormProps = {
    mode: 'create' | 'edit'
    accounts: Account[]
    sections: SectionWithCategories[]
    optionsAvailable?: TransactionOptionAvailability
    initialValues?: TransactionFormValues
    isPending?: boolean
    isDeletePending?: boolean
    errorMessage?: string | null
    optionsState?: ReactNode
    onDelete?: () => void
    onSubmit: (values: TransactionFormValues) => Promise<void> | void
}

export type TransactionOptionAvailability = {
    accounts: boolean
    categories: boolean
}

export const TransactionForm = ({
    mode,
    accounts,
    sections,
    optionsAvailable,
    initialValues,
    isPending = false,
    isDeletePending = false,
    errorMessage,
    optionsState,
    onDelete,
    onSubmit,
}: TransactionFormProps) => {
    const allowMissingAccountFields = useMemo<TransactionAccountField[]>(() => {
        if (mode !== 'edit' || !initialValues) return []
        if (initialValues.type === 'TRANSFER') {
            return (['fromAccountId', 'toAccountId'] as const).filter(
                (field) => !initialValues[field],
            )
        }
        return initialValues.accountId ? [] : ['accountId']
    }, [initialValues, mode])
    const accountsAvailable = optionsAvailable?.accounts ?? true
    const categoriesAvailable = optionsAvailable?.categories ?? true
    const formSchema = useMemo(
        () =>
            createTransactionFormSchema(
                allowMissingAccountFields,
                mode === 'edit' ? initialValues?.type : undefined,
            ),
        [allowMissingAccountFields, initialValues?.type, mode],
    )
    const {
        register,
        handleSubmit,
        control,
        reset,
        setValue,
        formState: { errors, isSubmitting },
    } = useForm<TransactionFormInput, unknown, TransactionFormValues>({
        resolver: zodResolver(formSchema),
        defaultValues: initialValues ?? defaultTransactionFormValues,
    })

    useEffect(() => reset(initialValues ?? defaultTransactionFormValues), [initialValues, reset])

    const type = useWatch({ control, name: 'type' })
    const accountId = useWatch({ control, name: 'accountId' })
    const categoryId = useWatch({ control, name: 'categoryId' })
    const hasMissingOriginalAccount =
        mode === 'edit' && initialValues?.type === type && initialValues.accountId === null
    const hasMissingOriginalSource =
        mode === 'edit' &&
        initialValues?.type === 'TRANSFER' &&
        type === 'TRANSFER' &&
        initialValues.fromAccountId === null
    const hasMissingOriginalDestination =
        mode === 'edit' &&
        initialValues?.type === 'TRANSFER' &&
        type === 'TRANSFER' &&
        initialValues.toAccountId === null

    useEffect(() => {
        if (type === 'TRANSFER') {
            setValue('accountId', null)
            setValue('categoryId', null)
            setValue('merchant', null)
        } else {
            setValue('fromAccountId', null)
            setValue('toAccountId', null)
        }
    }, [type, setValue])

    useEffect(() => {
        if (
            mode !== 'create' ||
            type === 'TRANSFER' ||
            (accountId !== null && accountId !== undefined) ||
            !accountsAvailable
        )
            return

        const defaultAccount = accounts.find((account) => account.isSystem)
        if (defaultAccount) {
            setValue('accountId', defaultAccount.id, {
                shouldDirty: false,
                shouldTouch: false,
                shouldValidate: true,
            })
        }
    }, [accountId, accounts, accountsAvailable, mode, setValue, type])

    useEffect(() => {
        if (type === 'TRANSFER' || categoryId || !categoriesAvailable) return

        const defaultCategoryId = sections
            .flatMap((section) => section.categories)
            .find((category) => category.isSystem)?.id
        if (defaultCategoryId) {
            setValue('categoryId', defaultCategoryId, {
                shouldDirty: false,
                shouldTouch: false,
                shouldValidate: true,
            })
        }
    }, [categoriesAvailable, categoryId, sections, setValue, type])

    const submit = async (values: TransactionFormValues) => {
        const normalized = { ...values }
        if (!normalized.categoryId) normalized.categoryId = null
        if (!normalized.merchant) normalized.merchant = null
        if (!normalized.note) normalized.note = null
        await onSubmit(normalized)
    }

    return (
        <form
            onSubmit={handleSubmit(async (values) => await submit(values))}
            noValidate
            className="flex min-h-0 flex-1 flex-col"
        >
            <DrawerBody className="space-y-5 py-4">
                {optionsState}
                <Controller
                    name="type"
                    control={control}
                    render={({ field }) => (
                        <Fieldset className="space-y-1.5">
                            <FieldLegend id="type-label" className="sr-only">
                                Type
                            </FieldLegend>
                            <RadioGroup
                                aria-labelledby="type-label"
                                aria-invalid={Boolean(errors.type)}
                                aria-describedby={errors.type ? 'type-error' : undefined}
                                required
                                value={field.value}
                                onValueChange={field.onChange}
                                onBlur={field.onBlur}
                                orientation="horizontal"
                                className="grid grid-cols-3 gap-0"
                            >
                                {[
                                    { value: 'INCOME', label: 'Income' },
                                    { value: 'EXPENSE', label: 'Expense' },
                                    { value: 'TRANSFER', label: 'Transfer' },
                                ].map((option) => (
                                    <RadioGroupItem
                                        key={option.value}
                                        ref={field.value === option.value ? field.ref : undefined}
                                        value={option.value}
                                        disabled={isPending || isSubmitting}
                                        showIndicator={false}
                                        className="h-11 w-full min-w-0 justify-center whitespace-nowrap rounded-none border-0 bg-transparent px-1 text-xs font-normal uppercase tracking-wide text-muted-foreground data-checked:font-semibold data-checked:text-foreground"
                                    >
                                        <span>{option.label}</span>
                                    </RadioGroupItem>
                                ))}
                            </RadioGroup>
                            <FieldError id="type-error">{errors.type?.message}</FieldError>
                        </Fieldset>
                    )}
                />

                <Controller
                    name="amount"
                    control={control}
                    render={({ field, fieldState }) => (
                        <CurrencyInput
                            id="amount"
                            name={field.name}
                            ref={field.ref}
                            value={
                                field.value === null || field.value === undefined
                                    ? null
                                    : String(field.value)
                            }
                            onValueChange={field.onChange}
                            onBlur={field.onBlur}
                            label="Amount"
                            hideLabel
                            required
                            currency="CAD"
                            locale="fr-CA"
                            min="0.01"
                            max={MAX_MONEY_AMOUNT}
                            error={fieldState.error?.message}
                            className="h-16 border-0 bg-transparent px-1 text-center text-4xl font-semibold tracking-tight tabular-nums shadow-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 sm:text-5xl"
                        />
                    )}
                />

                <Controller
                    name="date"
                    control={control}
                    render={({ field, fieldState }) => (
                        <DateNavigatorField
                            id="date"
                            label="Date"
                            date={
                                isValidDateOnly(field.value)
                                    ? parseDateOnly(field.value)
                                    : undefined
                            }
                            onSelect={(nextDate) =>
                                field.onChange(nextDate ? formatLocalDate(nextDate) : '')
                            }
                            onBlur={field.onBlur}
                            ref={field.ref}
                            required
                            error={fieldState.error?.message}
                            presentation="transaction"
                        />
                    )}
                />

                {type !== 'TRANSFER' && (
                    <Controller
                        name="accountId"
                        control={control}
                        render={({ field, fieldState }) => (
                            <AccountSelectionField
                                id="accountId"
                                label="Account"
                                name={field.name}
                                accounts={accounts}
                                disabled={!accountsAvailable}
                                required={!hasMissingOriginalAccount}
                                value={field.value ?? null}
                                valueLabel={
                                    hasMissingOriginalAccount && !field.value
                                        ? 'Deleted account'
                                        : undefined
                                }
                                description={
                                    hasMissingOriginalAccount
                                        ? 'The original account was deleted. Select an existing account to assign one.'
                                        : undefined
                                }
                                onValueChange={field.onChange}
                                onBlur={field.onBlur}
                                ref={field.ref}
                                error={fieldState.error?.message}
                                placeholder="Select account"
                            />
                        )}
                    />
                )}

                {type !== 'TRANSFER' && (
                    <Controller
                        name="categoryId"
                        control={control}
                        render={({ field, fieldState }) => {
                            return (
                                <CategorySelectionField
                                    id="categoryId"
                                    label="Category"
                                    name={field.name}
                                    sections={sections}
                                    disabled={!categoriesAvailable}
                                    required
                                    value={field.value ?? null}
                                    onValueChange={field.onChange}
                                    onBlur={field.onBlur}
                                    ref={field.ref}
                                    error={fieldState.error?.message}
                                    placeholder="Select category"
                                />
                            )
                        }}
                    />
                )}

                {(type === 'INCOME' || type === 'EXPENSE') && (
                    <TextField
                        id="merchant"
                        label="Merchant (optional)"
                        {...register('merchant' as const)}
                        error={errors.merchant?.message}
                    />
                )}

                {type === 'TRANSFER' && (
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                        <Controller
                            name="fromAccountId"
                            control={control}
                            render={({ field, fieldState }) => (
                                <AccountSelectionField
                                    id="fromAccountId"
                                    label="From account"
                                    name={field.name}
                                    accounts={accounts}
                                    disabled={!accountsAvailable}
                                    required={!hasMissingOriginalSource}
                                    value={field.value ?? null}
                                    valueLabel={
                                        hasMissingOriginalSource && !field.value
                                            ? 'Deleted account'
                                            : undefined
                                    }
                                    description={
                                        hasMissingOriginalSource
                                            ? 'The original account was deleted. Select an existing account to assign one.'
                                            : undefined
                                    }
                                    onValueChange={field.onChange}
                                    onBlur={field.onBlur}
                                    ref={field.ref}
                                    error={fieldState.error?.message}
                                    placeholder="Select account"
                                />
                            )}
                        />
                        <Controller
                            name="toAccountId"
                            control={control}
                            render={({ field, fieldState }) => (
                                <AccountSelectionField
                                    id="toAccountId"
                                    label="To account"
                                    name={field.name}
                                    accounts={accounts}
                                    disabled={!accountsAvailable}
                                    required={!hasMissingOriginalDestination}
                                    value={field.value ?? null}
                                    valueLabel={
                                        hasMissingOriginalDestination && !field.value
                                            ? 'Deleted account'
                                            : undefined
                                    }
                                    description={
                                        hasMissingOriginalDestination
                                            ? 'The original account was deleted. Select an existing account to assign one.'
                                            : undefined
                                    }
                                    onValueChange={field.onChange}
                                    onBlur={field.onBlur}
                                    ref={field.ref}
                                    error={fieldState.error?.message}
                                    placeholder="Select account"
                                />
                            )}
                        />
                    </div>
                )}

                <TextareaField
                    id="note"
                    label="Note (optional)"
                    {...register('note' as const)}
                    error={errors.note?.message}
                    rows={2}
                />

                <FormError message={errorMessage} />
            </DrawerBody>
            <DrawerFooter className="mt-0 flex-row gap-3 pt-3">
                {onDelete ? (
                    <FormDeleteButton
                        label="Delete transaction"
                        disabled={isPending || isSubmitting || isDeletePending}
                        isLoading={isDeletePending}
                        loadingText="Deleting..."
                        onClick={onDelete}
                    />
                ) : null}
                <Button
                    type="submit"
                    className={onDelete ? 'h-11 min-w-0 flex-[1.4]' : 'h-11 w-full'}
                    isLoading={isPending || isSubmitting}
                    loadingText="Saving..."
                >
                    Save
                </Button>
            </DrawerFooter>
        </form>
    )
}

export default TransactionForm
