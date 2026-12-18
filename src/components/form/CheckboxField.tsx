import { type ComponentPropsWithoutRef, type ComponentRef, forwardRef } from 'react'

import { Checkbox } from '@/components/ui'

import { FormField } from './FormField'

export interface CheckboxFieldProps extends Omit<
    ComponentPropsWithoutRef<typeof Checkbox>,
    'children' | 'id' | 'className'
> {
    id: string
    label: string
    description?: string
    error?: string
    className?: string
    fieldClassName?: string
}

export const CheckboxField = forwardRef<ComponentRef<typeof Checkbox>, CheckboxFieldProps>(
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
            labelPosition="after"
            className={fieldClassName}
            aria-describedby={ariaDescribedBy}
            aria-invalid={ariaInvalid}
            aria-label={ariaLabel}
            aria-labelledby={ariaLabelledBy}
            aria-required={ariaRequired}
        >
            {(controlProps) => (
                <Checkbox {...props} {...controlProps} ref={ref} className={className} />
            )}
        </FormField>
    ),
)

CheckboxField.displayName = 'CheckboxField'
