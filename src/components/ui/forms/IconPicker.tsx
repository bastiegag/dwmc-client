import { type AriaAttributes, type FocusEventHandler, forwardRef } from 'react'

import { Radio as RadioPrimitive } from '@base-ui/react/radio'
import { Check } from 'lucide-react'

import { cn } from '@/lib/utils'
import {
    FINANCE_ICON_REGISTRY,
    type FinanceIconName,
    isFinanceIconName,
} from '@/shared/finance-icons'

import { RadioGroup } from './RadioGroup'

export interface IconPickerProps {
    id?: string
    value: FinanceIconName
    onValueChange: (value: FinanceIconName) => void
    onBlur?: FocusEventHandler<HTMLDivElement>
    disabled?: boolean
    required?: boolean
    invalid?: boolean
    'aria-label'?: string
    'aria-invalid'?: AriaAttributes['aria-invalid']
    'aria-required'?: AriaAttributes['aria-required']
    'aria-describedby'?: string
    'aria-labelledby'?: string
    searchQuery?: string
    onOptionClick?: (value: FinanceIconName) => void
}

export const IconPicker = forwardRef<HTMLButtonElement, IconPickerProps>(
    (
        {
            id,
            value,
            onValueChange,
            onBlur,
            disabled = false,
            required = false,
            invalid = false,
            'aria-label': ariaLabel,
            'aria-invalid': ariaInvalid,
            'aria-required': ariaRequired,
            'aria-describedby': ariaDescribedby,
            'aria-labelledby': ariaLabelledby,
            searchQuery = '',
            onOptionClick,
        },
        ref,
    ) => {
        const query = searchQuery.trim().toLocaleLowerCase()
        const icons = FINANCE_ICON_REGISTRY.filter(
            ({ label, value: iconName }) =>
                label.toLocaleLowerCase().includes(query) ||
                iconName.toLocaleLowerCase().includes(query),
        )

        return (
            <RadioGroup
                id={id}
                aria-label={ariaLabelledby ? undefined : (ariaLabel ?? 'Icon')}
                aria-labelledby={ariaLabelledby}
                aria-describedby={ariaDescribedby}
                aria-invalid={ariaInvalid ?? (invalid || undefined)}
                aria-required={required ? true : ariaRequired}
                aria-orientation="horizontal"
                value={value}
                disabled={disabled}
                onBlur={onBlur}
                onValueChange={(nextValue) => {
                    if (isFinanceIconName(nextValue)) onValueChange(nextValue)
                }}
                className="mx-auto grid w-fit max-w-full grid-cols-5 justify-center gap-2 sm:grid-cols-10"
            >
                {icons.length ? (
                    icons.map(({ value: iconName, label, Component }, index) => (
                        <RadioPrimitive.Root
                            key={iconName}
                            ref={index === 0 ? ref : undefined}
                            value={iconName}
                            onClick={() => onOptionClick?.(iconName)}
                            disabled={disabled}
                            nativeButton
                            render={<button type="button" />}
                            aria-label={label}
                            data-invalid={invalid || undefined}
                            className={cn(
                                'relative flex size-11 items-center justify-center rounded-md',
                                'bg-transparent text-muted-foreground transition-colors motion-reduce:transition-none',
                                'hover:bg-accent hover:text-accent-foreground',
                                'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                                'focus-visible:ring-offset-2 focus-visible:ring-offset-background',
                                'data-checked:bg-primary-background data-checked:text-primary',
                                'data-checked:ring-2 data-checked:ring-primary',
                                'data-invalid:ring-2 data-invalid:ring-destructive',
                                'data-disabled:cursor-not-allowed data-disabled:opacity-50',
                            )}
                        >
                            <Component className="size-5" aria-hidden="true" />
                            <RadioPrimitive.Indicator
                                className="absolute right-1 top-1 flex size-3 items-center justify-center"
                                aria-hidden="true"
                            >
                                <Check className="size-3" />
                            </RadioPrimitive.Indicator>
                        </RadioPrimitive.Root>
                    ))
                ) : (
                    <p className="col-span-full py-8 text-center text-sm text-muted-foreground">
                        No icons match your search.
                    </p>
                )}
            </RadioGroup>
        )
    },
)

IconPicker.displayName = 'IconPicker'
