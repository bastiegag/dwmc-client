import { forwardRef, type TextareaHTMLAttributes } from 'react'

import { Textarea } from '@/components/ui'

import { FormField } from './FormField'

export interface TextareaFieldProps extends Omit<
    TextareaHTMLAttributes<HTMLTextAreaElement>,
    'id'
> {
    id: string
    label: string
    description?: string
    error?: string
    fieldClassName?: string
    'aria-describedby'?: string
}

export const TextareaField = forwardRef<HTMLTextAreaElement, TextareaFieldProps>(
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
            'aria-required': ariaRequired,
            ...props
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
                <Textarea {...props} {...controlProps} ref={ref} className={className} />
            )}
        </FormField>
    ),
)

TextareaField.displayName = 'TextareaField'
