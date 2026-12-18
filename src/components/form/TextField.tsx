import { forwardRef, type InputHTMLAttributes } from 'react'

import { Input } from '@/components/ui'

import { FormField } from './FormField'

export interface TextFieldProps extends InputHTMLAttributes<HTMLInputElement> {
    id: string
    label: string
    description?: string
    error?: string
}

export const TextField = forwardRef<HTMLInputElement, TextFieldProps>(
    (
        {
            id,
            label,
            description,
            error,
            required,
            disabled,
            className,
            'aria-describedby': ariaDescribedBy,
            'aria-invalid': ariaInvalid,
            'aria-label': ariaLabel,
            'aria-labelledby': ariaLabelledBy,
            'aria-required': ariaRequired,
            ...props
        },
        ref,
    ) => {
        return (
            <FormField
                id={id}
                label={label}
                description={description}
                error={error}
                required={required}
                disabled={disabled}
                aria-describedby={ariaDescribedBy}
                aria-invalid={ariaInvalid}
                aria-label={ariaLabel}
                aria-labelledby={ariaLabelledBy}
                aria-required={ariaRequired}
            >
                {(controlProps) => (
                    <Input {...props} {...controlProps} ref={ref} className={className} />
                )}
            </FormField>
        )
    },
)

TextField.displayName = 'TextField'
