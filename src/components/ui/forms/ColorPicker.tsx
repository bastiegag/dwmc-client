import { type AriaAttributes, type FocusEventHandler, forwardRef } from 'react'

import { cn } from '@/lib/utils'
import {
    isSemanticColor,
    SEMANTIC_COLOR_OPTIONS,
    type SemanticColor,
} from '@/shared/semantic-colors'

import { RadioGroup, RadioGroupItem } from './RadioGroup'

export interface ColorPickerProps {
    id?: string
    value: SemanticColor
    onValueChange: (value: SemanticColor) => void
    onBlur?: FocusEventHandler<HTMLDivElement>
    disabled?: boolean
    required?: boolean
    invalid?: boolean
    'aria-label'?: string
    'aria-invalid'?: AriaAttributes['aria-invalid']
    'aria-required'?: AriaAttributes['aria-required']
    'aria-describedby'?: string
    'aria-labelledby'?: string
    onOptionClick?: (value: SemanticColor) => void
}

export const ColorPicker = forwardRef<HTMLButtonElement, ColorPickerProps>(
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
            onOptionClick,
        },
        ref,
    ) => (
        <RadioGroup
            id={id}
            aria-label={ariaLabelledby ? undefined : (ariaLabel ?? 'Color')}
            aria-labelledby={ariaLabelledby}
            aria-describedby={ariaDescribedby}
            aria-invalid={ariaInvalid ?? (invalid || undefined)}
            aria-required={required ? true : ariaRequired}
            aria-orientation="horizontal"
            value={value}
            disabled={disabled}
            onBlur={onBlur}
            onValueChange={(nextValue) => {
                if (isSemanticColor(nextValue)) onValueChange(nextValue)
            }}
            className="flex flex-wrap gap-3"
        >
            {SEMANTIC_COLOR_OPTIONS.map((option, index) => (
                <RadioGroupItem
                    key={option.value}
                    ref={index === 0 ? ref : undefined}
                    value={option.value}
                    onClick={() => onOptionClick?.(option.value)}
                    aria-label={`${option.label} color`}
                    data-invalid={invalid || undefined}
                    showIndicator={false}
                    className={cn(
                        'size-8 border-0',
                        'focus-visible:ring-2 focus-visible:ring-ring',
                        'data-checked:ring-offset-2 data-checked:ring-2 data-checked:ring-ring',
                        option.swatchClassName,
                        option.selectedTextClassName,
                    )}
                />
            ))}
        </RadioGroup>
    ),
)

ColorPicker.displayName = 'ColorPicker'
