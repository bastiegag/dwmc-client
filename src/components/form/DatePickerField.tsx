import { type ComponentRef, forwardRef } from 'react'

import { DatePicker, type DatePickerProps } from '@/components/ui'

import { isAriaInvalid, mergeDescribedBy } from './fieldUtils'
import { FormField } from './FormField'

export interface DatePickerFieldProps extends Omit<DatePickerProps, 'id' | 'className'> {
    id: string
    label: string
    description?: string
    error?: string
    required?: boolean
    fieldClassName?: string
    className?: string
    'aria-describedby'?: string
}

export const DatePickerField = forwardRef<ComponentRef<typeof DatePicker>, DatePickerFieldProps>(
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
            'aria-describedby': ariaDescribedBy,
            'aria-invalid': ariaInvalid,
            'aria-label': ariaLabel,
            'aria-labelledby': ariaLabelledBy,
            ...datePickerProps
        },
        ref,
    ) => (
        <FormField
            id={id}
            label={label}
            description={description}
            error={error}
            required={required}
            disabled={disabled}
            className={fieldClassName}
            aria-describedby={ariaDescribedBy}
            aria-invalid={ariaInvalid}
            aria-label={ariaLabel}
            aria-labelledby={ariaLabelledBy}
        >
            {(controlProps) => {
                const describedBy = mergeDescribedBy(
                    controlProps['aria-describedby'],
                    controlProps.required ? `${id}-required` : undefined,
                )

                return (
                    <>
                        <DatePicker
                            {...datePickerProps}
                            ref={ref}
                            id={controlProps.id}
                            disabled={controlProps.disabled}
                            aria-label={controlProps['aria-label']}
                            aria-labelledby={controlProps['aria-labelledby']}
                            aria-describedby={describedBy}
                            data-invalid={isAriaInvalid(controlProps['aria-invalid']) || undefined}
                            data-required={controlProps.required || undefined}
                            className={className}
                        />
                        {controlProps.required && (
                            <span id={`${id}-required`} className="sr-only">
                                Required
                            </span>
                        )}
                    </>
                )
            }}
        </FormField>
    ),
)

DatePickerField.displayName = 'DatePickerField'
