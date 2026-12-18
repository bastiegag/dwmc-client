import { type AriaAttributes, type ComponentRef, forwardRef, useEffect, useState } from 'react'

import { FinanceIcon, IconPicker, type IconPickerProps } from '@/components/ui'
import { SelectionDrawer } from '@/components/ui/overlays/SelectionDrawer'

import { cn } from '@/lib/utils'
import { FINANCE_ICON_REGISTRY } from '@/shared/finance-icons'
import { useIsMobile } from '@/shared/media/use-is-mobile'

import { Field, FieldDescription, FieldError, FieldLegend, Fieldset } from './Field'
import { getFieldDescribedBy, isAriaInvalid } from './fieldUtils'
import { SelectionFieldRow } from './SelectionFieldRow'

export type IconPickerFieldProps = Omit<
    IconPickerProps,
    | 'id'
    | 'required'
    | 'disabled'
    | 'invalid'
    | 'aria-label'
    | 'aria-invalid'
    | 'aria-required'
    | 'aria-labelledby'
    | 'aria-describedby'
    | 'searchQuery'
    | 'onOptionClick'
> &
    Pick<
        AriaAttributes,
        'aria-describedby' | 'aria-invalid' | 'aria-label' | 'aria-labelledby' | 'aria-required'
    > & {
        id: string
        label: string
        description?: string
        error?: string
        required?: boolean
        disabled?: boolean
        className?: string
        fieldClassName?: string
        searchable?: boolean
    }

export const IconPickerField = forwardRef<ComponentRef<typeof IconPicker>, IconPickerFieldProps>(
    (
        {
            id,
            label,
            description,
            error,
            required,
            disabled,
            className,
            fieldClassName,
            searchable = true,
            'aria-describedby': ariaDescribedBy,
            'aria-invalid': ariaInvalid,
            'aria-label': ariaLabel,
            'aria-labelledby': ariaLabelledBy,
            'aria-required': ariaRequired,
            ...pickerProps
        },
        ref,
    ) => {
        const isMobile = useIsMobile()
        const [open, setOpen] = useState(false)
        const [search, setSearch] = useState('')
        useEffect(() => {
            if (!searchable) setSearch('')
        }, [searchable])
        const selectedIcon = FINANCE_ICON_REGISTRY.find(
            (option) => option.value === pickerProps.value,
        )
        const describedBy = getFieldDescribedBy(id, ariaDescribedBy, description, error)
        const invalid = error ? true : ariaInvalid
        const isInvalid = isAriaInvalid(invalid)
        const labelledBy = ariaLabelledBy ?? (!ariaLabel ? `${id}-legend` : undefined)

        return (
            <Field invalid={isInvalid} disabled={disabled} className={fieldClassName}>
                <Fieldset disabled={disabled} className={cn('space-y-1.5', className)}>
                    <FieldLegend id={`${id}-legend`} variant="label">
                        {label}
                        {required && (
                            <span className="ml-1 text-destructive-border" aria-hidden="true">
                                *
                            </span>
                        )}
                    </FieldLegend>
                    {isMobile ? (
                        <SelectionDrawer
                            open={open}
                            onOpenChange={(nextOpen) => {
                                setOpen(nextOpen)
                                if (!nextOpen) setSearch('')
                            }}
                            title="Choose icon"
                            trigger={
                                <SelectionFieldRow
                                    ref={ref}
                                    id={id}
                                    label={label}
                                    value={selectedIcon?.label ?? 'Choose icon'}
                                    disabled={disabled}
                                    aria-label={ariaLabel}
                                    aria-labelledby={ariaLabelledBy}
                                    aria-describedby={describedBy}
                                    data-invalid={isInvalid || undefined}
                                    data-required={required || undefined}
                                    leading={
                                        <FinanceIcon
                                            icon={selectedIcon?.value}
                                            shape="rounded"
                                            size="md"
                                        />
                                    }
                                />
                            }
                            search={
                                searchable
                                    ? {
                                          label: 'Search icons',
                                          value: search,
                                          onChange: setSearch,
                                      }
                                    : undefined
                            }
                        >
                            <IconPicker
                                {...pickerProps}
                                id={id}
                                required={required}
                                disabled={disabled}
                                invalid={isInvalid}
                                aria-label={ariaLabel}
                                aria-invalid={invalid}
                                aria-required={required ? true : ariaRequired}
                                aria-labelledby={labelledBy}
                                aria-describedby={describedBy}
                                searchQuery={searchable ? search : ''}
                                onOptionClick={(option) => {
                                    if (option === pickerProps.value) setOpen(false)
                                }}
                                onValueChange={(value) => {
                                    pickerProps.onValueChange(value)
                                    setOpen(false)
                                }}
                            />
                        </SelectionDrawer>
                    ) : (
                        <IconPicker
                            {...pickerProps}
                            ref={ref}
                            id={id}
                            required={required}
                            disabled={disabled}
                            invalid={isInvalid}
                            aria-label={ariaLabel}
                            aria-invalid={invalid}
                            aria-required={required ? true : ariaRequired}
                            aria-labelledby={labelledBy}
                            aria-describedby={describedBy}
                        />
                    )}
                    {description && (
                        <FieldDescription id={`${id}-description`}>{description}</FieldDescription>
                    )}
                    <FieldError id={`${id}-error`}>{error}</FieldError>
                </Fieldset>
            </Field>
        )
    },
)

IconPickerField.displayName = 'IconPickerField'
