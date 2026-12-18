import {
    type AriaAttributes,
    Children,
    type ComponentPropsWithoutRef,
    type ComponentRef,
    forwardRef,
    isValidElement,
    type ReactNode,
    useState,
} from 'react'

import { type Select, type SelectContentProps, type SelectTrigger } from '@/components/ui'

import { FormField } from './FormField'
import {
    ResponsiveSelect,
    type ResponsiveSelectGroup,
    type ResponsiveSelectOption,
    type ResponsiveSelectSearch,
} from './ResponsiveSelect'

export type SelectFieldOption = ResponsiveSelectOption

export type SelectFieldGroup = ResponsiveSelectGroup

export interface SelectFieldProps extends Omit<
    ComponentPropsWithoutRef<typeof Select>,
    'children' | 'value' | 'defaultValue' | 'onValueChange'
> {
    id: string
    label: string
    description?: string
    error?: string
    placeholder?: string
    options?: SelectFieldOption[]
    groups?: SelectFieldGroup[]
    search?: ResponsiveSelectSearch
    searchable?: boolean
    title?: string
    valueLabel?: ReactNode
    value?: string | null
    defaultValue?: string
    onValueChange?: (value: string, ...details: unknown[]) => void
    children?: ReactNode
    className?: string
    fieldClassName?: string
    contentProps?: Omit<SelectContentProps, 'children'>
    onBlur?: React.FocusEventHandler<HTMLButtonElement>
    'aria-describedby'?: string
    'aria-invalid'?: AriaAttributes['aria-invalid']
    'aria-label'?: string
    'aria-labelledby'?: string
    'aria-required'?: AriaAttributes['aria-required']
}

export const SelectField = forwardRef<ComponentRef<typeof SelectTrigger>, SelectFieldProps>(
    (
        {
            id,
            label,
            description,
            error,
            placeholder = 'Select an option',
            options,
            groups,
            search,
            searchable,
            title,
            valueLabel,
            children,
            className,
            fieldClassName,
            contentProps,
            required,
            disabled,
            value,
            defaultValue,
            onValueChange,
            onBlur,
            'aria-describedby': ariaDescribedBy,
            'aria-invalid': ariaInvalid,
            'aria-label': ariaLabel,
            'aria-labelledby': ariaLabelledBy,
            'aria-required': ariaRequired,
            ...selectProps
        },
        ref,
    ) => {
        const [uncontrolledValue, setUncontrolledValue] = useState(value ?? defaultValue)
        const selectedValue = value !== undefined ? value : uncontrolledValue
        const allOptions = [
            ...(options ?? []),
            ...(groups?.flatMap((group) => group.options) ?? []),
        ]
        const selectedLabel =
            valueLabel ?? allOptions.find((option) => option.value === selectedValue)?.label
        const childrenOptions: SelectFieldOption[] = []
        const collectChildOptions = (nodes: ReactNode) => {
            Children.forEach(nodes, (node) => {
                if (!isValidElement(node)) return

                const childProps = node.props as {
                    value?: unknown
                    disabled?: boolean
                    children?: ReactNode
                }
                if (typeof childProps.value === 'string') {
                    childrenOptions.push({
                        value: childProps.value,
                        label: childProps.children,
                        disabled: childProps.disabled,
                    })
                    return
                }
                collectChildOptions(childProps.children)
            })
        }
        collectChildOptions(children)
        const mobileOptions = options?.length || groups?.length ? allOptions : childrenOptions
        const handleValueChange: NonNullable<SelectFieldProps['onValueChange']> = (
            nextValue,
            ...details
        ) => {
            if (value === undefined) setUncontrolledValue(nextValue)
            onValueChange?.(nextValue, ...details)
        }

        return (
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
                    <ResponsiveSelect
                        {...selectProps}
                        id={controlProps.id}
                        label={label}
                        value={value}
                        defaultValue={defaultValue}
                        onValueChange={handleValueChange}
                        required={controlProps.required}
                        disabled={controlProps.disabled}
                        aria-describedby={controlProps['aria-describedby']}
                        aria-invalid={controlProps['aria-invalid']}
                        aria-label={controlProps['aria-label']}
                        aria-labelledby={controlProps['aria-labelledby']}
                        aria-required={controlProps['aria-required']}
                        ref={ref}
                        onBlur={onBlur}
                        placeholder={placeholder}
                        valueLabel={selectedLabel}
                        options={options}
                        groups={groups}
                        search={search}
                        searchable={searchable}
                        title={title}
                        mobileOptions={mobileOptions}
                        className={className}
                        contentProps={contentProps}
                        children={children}
                    />
                )}
            </FormField>
        )
    },
)

SelectField.displayName = 'SelectField'
