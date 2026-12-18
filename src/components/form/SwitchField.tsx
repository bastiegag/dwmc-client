import { type ComponentPropsWithoutRef, type ComponentRef, forwardRef } from 'react'

import { Switch } from '@/components/ui'

import { FormField } from './FormField'

export interface SwitchFieldProps extends Omit<
    ComponentPropsWithoutRef<typeof Switch>,
    'id' | 'className'
> {
    id: string
    label: string
    description?: string
    error?: string
    className?: string
    fieldClassName?: string
}

export const SwitchField = forwardRef<ComponentRef<typeof Switch>, SwitchFieldProps>(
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
                <Switch {...props} {...controlProps} ref={ref} className={className} />
            )}
        </FormField>
    ),
)

SwitchField.displayName = 'SwitchField'
