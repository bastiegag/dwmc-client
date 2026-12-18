import { type ComponentPropsWithoutRef, type ComponentRef, forwardRef } from 'react'

import {
    NumberField,
    NumberFieldDecrement,
    NumberFieldGroup,
    NumberFieldIncrement,
    NumberFieldInput,
} from '@/components/ui'

import { FormField } from './FormField'

export interface NumberInputFieldProps extends Omit<
    ComponentPropsWithoutRef<typeof NumberField>,
    'children'
> {
    id: string
    label: string
    description?: string
    error?: string
    required?: boolean
    readOnly?: boolean
    className?: string
    inputClassName?: string
    fieldClassName?: string
    'aria-describedby'?: string
}

export const NumberInputField = forwardRef<
    ComponentRef<typeof NumberFieldInput>,
    NumberInputFieldProps
>(
    (
        {
            id,
            label,
            description,
            error,
            required,
            disabled,
            readOnly,
            className,
            inputClassName,
            fieldClassName,
            'aria-describedby': ariaDescribedBy,
            'aria-invalid': ariaInvalid,
            'aria-label': ariaLabel,
            'aria-labelledby': ariaLabelledBy,
            'aria-required': ariaRequired,
            ...numberFieldProps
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
            aria-required={ariaRequired}
        >
            {(controlProps) => (
                <NumberField
                    {...numberFieldProps}
                    disabled={controlProps.disabled}
                    required={controlProps.required}
                >
                    <NumberFieldGroup className={className}>
                        <NumberFieldDecrement aria-label={`Decrease ${label}`} />
                        <NumberFieldInput
                            {...controlProps}
                            ref={ref}
                            readOnly={readOnly}
                            className={inputClassName}
                        />
                        <NumberFieldIncrement aria-label={`Increase ${label}`} />
                    </NumberFieldGroup>
                </NumberField>
            )}
        </FormField>
    ),
)

NumberInputField.displayName = 'NumberInputField'
