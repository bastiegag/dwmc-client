import {
    type AriaAttributes,
    type ChangeEventHandler,
    type FocusEventHandler,
    forwardRef,
    type ReactNode,
} from 'react'

import {
    Combobox,
    ComboboxContent,
    ComboboxEmpty,
    ComboboxInput,
    ComboboxItem,
    ComboboxList,
} from '@/components/ui'

import { FormField } from './FormField'

export interface ComboboxFieldProps extends Pick<
    AriaAttributes,
    'aria-describedby' | 'aria-invalid' | 'aria-label' | 'aria-labelledby' | 'aria-required'
> {
    id: string
    label: string
    options: string[]
    value?: string | null
    defaultValue?: string | null
    onValueChange?: (value: string | null) => void
    name?: string
    description?: string
    error?: string
    placeholder?: string
    emptyMessage?: string
    required?: boolean
    disabled?: boolean
    readOnly?: boolean
    renderOption?: (option: string) => ReactNode
    children?: ReactNode
    className?: string
    fieldClassName?: string
    onInputChange?: ChangeEventHandler<HTMLInputElement>
    onBlur?: FocusEventHandler<HTMLInputElement>
}

export const ComboboxField = forwardRef<HTMLInputElement, ComboboxFieldProps>(
    (
        {
            id,
            label,
            options,
            value,
            defaultValue,
            onValueChange,
            name,
            description,
            error,
            placeholder = 'Choose an option',
            emptyMessage = 'No options found.',
            required,
            disabled,
            readOnly,
            renderOption,
            children,
            className,
            fieldClassName,
            onInputChange,
            onBlur,
            'aria-describedby': ariaDescribedBy,
            'aria-invalid': ariaInvalid,
            'aria-label': ariaLabel,
            'aria-labelledby': ariaLabelledBy,
            'aria-required': ariaRequired,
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
                <Combobox
                    items={options}
                    value={value}
                    defaultValue={defaultValue}
                    onValueChange={onValueChange}
                    disabled={controlProps.disabled}
                >
                    <ComboboxInput
                        {...controlProps}
                        ref={ref}
                        name={name}
                        placeholder={placeholder}
                        readOnly={readOnly}
                        onChange={onInputChange}
                        onBlur={onBlur}
                        className={className}
                    />
                    <ComboboxContent>
                        {children ?? (
                            <>
                                <ComboboxEmpty>{emptyMessage}</ComboboxEmpty>
                                <ComboboxList>
                                    {(option: string) => (
                                        <ComboboxItem key={option} value={option}>
                                            {renderOption ? renderOption(option) : option}
                                        </ComboboxItem>
                                    )}
                                </ComboboxList>
                            </>
                        )}
                    </ComboboxContent>
                </Combobox>
            )}
        </FormField>
    ),
)

ComboboxField.displayName = 'ComboboxField'
