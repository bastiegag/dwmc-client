import { type AriaAttributes, type ComponentRef, forwardRef, useState } from 'react'

import { ColorPicker, type ColorPickerProps } from '@/components/ui'
import { SelectionDrawer } from '@/components/ui/overlays/SelectionDrawer'

import { cn } from '@/lib/utils'
import { useIsMobile } from '@/shared/media/use-is-mobile'
import { SEMANTIC_COLOR_OPTIONS, type SemanticColor } from '@/shared/semantic-colors'

import { Field, FieldDescription, FieldError, FieldLegend, Fieldset } from './Field'
import { getFieldDescribedBy, isAriaInvalid } from './fieldUtils'
import { SelectionFieldRow } from './SelectionFieldRow'

export type ColorPickerFieldProps = Omit<
    ColorPickerProps,
    | 'id'
    | 'required'
    | 'disabled'
    | 'invalid'
    | 'aria-label'
    | 'aria-invalid'
    | 'aria-required'
    | 'aria-labelledby'
    | 'aria-describedby'
    | 'onOptionClick'
> &
    Pick<
        AriaAttributes,
        'aria-describedby' | 'aria-invalid' | 'aria-label' | 'aria-labelledby' | 'aria-required'
    > & {
        id: string
        label: string
        description?: string
        error?: string
        required?: boolean
        disabled?: boolean
        className?: string
        fieldClassName?: string
    }

export const ColorPickerField = forwardRef<ComponentRef<typeof ColorPicker>, ColorPickerFieldProps>(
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
            ...pickerProps
        },
        ref,
    ) => {
        const isMobile = useIsMobile()
        const [open, setOpen] = useState(false)
        const describedBy = getFieldDescribedBy(id, ariaDescribedBy, description, error)
        const invalid = error ? true : ariaInvalid
        const isInvalid = isAriaInvalid(invalid)
        const labelledBy = ariaLabelledBy ?? (!ariaLabel ? `${id}-legend` : undefined)
        const selectedColor = SEMANTIC_COLOR_OPTIONS.find(
            (option) => option.value === pickerProps.value,
        )

        return (
            <Field invalid={isInvalid} disabled={disabled} className={fieldClassName}>
                <Fieldset disabled={disabled} className={cn('space-y-1.5', className)}>
                    <FieldLegend id={`${id}-legend`} variant="label">
                        {label}
                        {required && (
                            <span className="ml-1 text-destructive-border" aria-hidden="true">
                                *
                            </span>
                        )}
                    </FieldLegend>
                    {isMobile ? (
                        <SelectionDrawer
                            open={open}
                            onOpenChange={setOpen}
                            title="Choose color"
                            trigger={
                                <SelectionFieldRow
                                    ref={ref}
                                    id={id}
                                    label={label}
                                    value={selectedColor?.label ?? 'Choose color'}
                                    disabled={disabled}
                                    aria-label={ariaLabel}
                                    aria-labelledby={ariaLabelledBy}
                                    aria-describedby={describedBy}
                                    data-invalid={isInvalid || undefined}
                                    data-required={required || undefined}
                                    leading={
                                        <span
                                            aria-hidden="true"
                                            className={cn(
                                                'block size-8 shrink-0 rounded-full border-0',
                                                selectedColor?.swatchClassName ?? 'bg-muted',
                                            )}
                                        />
                                    }
                                />
                            }
                        >
                            <ColorPicker
                                {...pickerProps}
                                id={id}
                                required={required}
                                disabled={disabled}
                                invalid={isInvalid}
                                aria-label={ariaLabel}
                                aria-invalid={invalid}
                                aria-required={required ? true : ariaRequired}
                                aria-labelledby={labelledBy}
                                aria-describedby={describedBy}
                                onOptionClick={(option) => {
                                    if (option === pickerProps.value) setOpen(false)
                                }}
                                onValueChange={(value: SemanticColor) => {
                                    pickerProps.onValueChange(value)
                                    setOpen(false)
                                }}
                            />
                        </SelectionDrawer>
                    ) : (
                        <ColorPicker
                            {...pickerProps}
                            ref={ref}
                            id={id}
                            required={required}
                            disabled={disabled}
                            invalid={isInvalid}
                            aria-label={ariaLabel}
                            aria-invalid={invalid}
                            aria-required={required ? true : ariaRequired}
                            aria-labelledby={labelledBy}
                            aria-describedby={describedBy}
                        />
                    )}
                    {description && (
                        <FieldDescription id={`${id}-description`}>{description}</FieldDescription>
                    )}
                    <FieldError id={`${id}-error`}>{error}</FieldError>
                </Fieldset>
            </Field>
        )
    },
)

ColorPickerField.displayName = 'ColorPickerField'
