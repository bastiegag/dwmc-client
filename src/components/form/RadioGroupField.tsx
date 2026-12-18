import {
    type AriaAttributes,
    type ComponentPropsWithoutRef,
    forwardRef,
    type ReactNode,
} from 'react'

import { RadioGroup, RadioGroupItem } from '@/components/ui'

import { Field, FieldDescription, FieldError, FieldLabel, FieldLegend, Fieldset } from './Field'
import { getFieldDescribedBy, isAriaInvalid } from './fieldUtils'

export interface RadioGroupFieldOption {
    value: string
    label: ReactNode
    disabled?: boolean
}

export type RadioGroupFieldProps = Omit<
    ComponentPropsWithoutRef<typeof RadioGroup>,
    | 'id'
    | 'children'
    | 'className'
    | 'aria-label'
    | 'aria-labelledby'
    | 'aria-describedby'
    | 'aria-invalid'
    | 'aria-required'
> &
    Pick<
        AriaAttributes,
        'aria-describedby' | 'aria-invalid' | 'aria-label' | 'aria-labelledby' | 'aria-required'
    > & {
        id: string
        label: string
        options: RadioGroupFieldOption[]
        description?: string
        error?: string
        required?: boolean
        className?: string
        fieldClassName?: string
    }

export const RadioGroupField = forwardRef<HTMLButtonElement, RadioGroupFieldProps>(
    (
        {
            id,
            label,
            options,
            description,
            error,
            required,
            disabled,
            className,
            fieldClassName,
            value,
            defaultValue,
            'aria-describedby': ariaDescribedBy,
            'aria-invalid': ariaInvalid,
            'aria-label': ariaLabel,
            'aria-labelledby': ariaLabelledBy,
            'aria-required': ariaRequired,
            ...radioGroupProps
        },
        ref,
    ) => {
        const describedBy = getFieldDescribedBy(id, ariaDescribedBy, description, error)
        const invalid = error ? true : (ariaInvalid ?? false)
        const labelledBy = ariaLabelledBy ?? (!ariaLabel ? `${id}-legend` : undefined)
        const selectedValue = value !== undefined ? value : defaultValue
        const focusIndex = Math.max(
            0,
            options.findIndex((option) => option.value === selectedValue),
        )

        return (
            <Field
                invalid={error ? true : isAriaInvalid(ariaInvalid)}
                disabled={disabled}
                className={fieldClassName}
            >
                <Fieldset disabled={disabled}>
                    <FieldLegend id={`${id}-legend`}>
                        {label}
                        {required && (
                            <span className="ml-1 text-destructive-border" aria-hidden="true">
                                *
                            </span>
                        )}
                    </FieldLegend>
                    <RadioGroup
                        {...radioGroupProps}
                        id={id}
                        value={value}
                        defaultValue={defaultValue}
                        disabled={disabled}
                        required={required}
                        aria-label={ariaLabel}
                        aria-labelledby={labelledBy}
                        aria-describedby={describedBy}
                        aria-invalid={invalid}
                        aria-required={required ? true : ariaRequired}
                        className={className}
                    >
                        {options.map((option, index) => {
                            const optionId = `${id}-${index}`
                            const optionDisabled = disabled || option.disabled

                            return (
                                <Field
                                    key={option.value}
                                    disabled={optionDisabled}
                                    className="flex items-center gap-2 space-y-0"
                                >
                                    <RadioGroupItem
                                        ref={index === focusIndex ? ref : undefined}
                                        id={optionId}
                                        value={option.value}
                                        disabled={optionDisabled}
                                    />
                                    <FieldLabel htmlFor={optionId}>{option.label}</FieldLabel>
                                </Field>
                            )
                        })}
                    </RadioGroup>
                    {description && (
                        <FieldDescription id={`${id}-description`}>{description}</FieldDescription>
                    )}
                    <FieldError id={`${id}-error`}>{error}</FieldError>
                </Fieldset>
            </Field>
        )
    },
)

RadioGroupField.displayName = 'RadioGroupField'
