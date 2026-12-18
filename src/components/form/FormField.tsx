import type { AriaAttributes, ReactNode } from 'react'

import { Field, FieldDescription, FieldError, FieldLabel } from './Field'
import { getFieldDescribedBy, isAriaInvalid } from './fieldUtils'

interface FormFieldControlProps extends Pick<
    AriaAttributes,
    'aria-describedby' | 'aria-invalid' | 'aria-label' | 'aria-labelledby' | 'aria-required'
> {
    id: string
    required?: boolean
    disabled?: boolean
}

export interface FormFieldProps {
    id: string
    label?: string
    error?: string
    description?: string
    required?: boolean
    disabled?: boolean
    labelPosition?: 'before' | 'after'
    labelClassName?: string
    'aria-describedby'?: string
    'aria-invalid'?: AriaAttributes['aria-invalid']
    'aria-label'?: string
    'aria-labelledby'?: string
    'aria-required'?: AriaAttributes['aria-required']
    children: (controlProps: FormFieldControlProps) => ReactNode
    className?: string
}

export const FormField = ({
    id,
    label,
    error,
    description,
    required = false,
    disabled = false,
    labelPosition = 'before',
    labelClassName,
    'aria-describedby': ariaDescribedBy,
    'aria-invalid': ariaInvalid,
    'aria-label': ariaLabel,
    'aria-labelledby': ariaLabelledBy,
    'aria-required': ariaRequired,
    children,
    className,
}: FormFieldProps) => {
    const controlProps: FormFieldControlProps = {
        id,
        required: required || undefined,
        disabled: disabled || undefined,
        'aria-describedby': getFieldDescribedBy(id, ariaDescribedBy, description, error),
        'aria-invalid': error ? true : (ariaInvalid ?? false),
        'aria-label': ariaLabel,
        'aria-labelledby': ariaLabelledBy ?? (!ariaLabel && label ? `${id}-label` : undefined),
        'aria-required': required ? true : ariaRequired,
    }

    const labelElement = label ? (
        <FieldLabel id={`${id}-label`} htmlFor={id} className={labelClassName}>
            {label}
            {required && (
                <span className="ml-1 text-destructive-border" aria-hidden="true">
                    *
                </span>
            )}
        </FieldLabel>
    ) : null

    return (
        <Field
            className={className}
            invalid={error ? true : isAriaInvalid(ariaInvalid)}
            disabled={disabled}
        >
            {labelPosition === 'after' ? (
                <div className="flex items-center gap-2">
                    {children(controlProps)}
                    {labelElement}
                </div>
            ) : (
                <>
                    {labelElement}
                    {children(controlProps)}
                </>
            )}

            {description && (
                <FieldDescription id={`${id}-description`}>{description}</FieldDescription>
            )}

            <FieldError id={`${id}-error`}>{error}</FieldError>
        </Field>
    )
}
