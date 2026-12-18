import { type ComponentRef, forwardRef } from 'react'

import { format, isValid } from 'date-fns'
import { enCA } from 'date-fns/locale'
import { ChevronLeft, ChevronRight } from 'lucide-react'

import { Button, DatePicker, type DatePickerProps } from '@/components/ui'

import { cn } from '@/lib/utils'

import { isAriaInvalid, mergeDescribedBy } from './fieldUtils'
import { FormField } from './FormField'

export interface DateNavigatorFieldProps extends Omit<DatePickerProps, 'id' | 'className'> {
    id: string
    label: string
    description?: string
    error?: string
    required?: boolean
    fieldClassName?: string
    className?: string
    presentation?: 'default' | 'transaction'
    isDateDisabled?: (date: Date) => boolean
    'aria-describedby'?: string
}

const stepLocalDate = (date: Date, amount: number) =>
    new Date(date.getFullYear(), date.getMonth(), date.getDate() + amount)

export const DateNavigatorField = forwardRef<
    ComponentRef<typeof DatePicker>,
    DateNavigatorFieldProps
>(
    (
        {
            id,
            label,
            description,
            error,
            required,
            disabled,
            fieldClassName,
            className,
            presentation = 'default',
            isDateDisabled,
            'aria-describedby': ariaDescribedBy,
            'aria-invalid': ariaInvalid,
            'aria-label': ariaLabel,
            'aria-labelledby': ariaLabelledBy,
            date,
            onSelect,
            disabledDates,
            locale = enCA,
            dateFormat = 'EEE, MMM d',
            onBlur,
        },
        ref,
    ) => {
        const selectedDate = date && isValid(date) ? date : undefined
        const baseDate = selectedDate ?? new Date()
        const previousDate = stepLocalDate(baseDate, -1)
        const nextDate = stepLocalDate(baseDate, 1)
        const calendarDisabledDates = [
            ...(disabledDates
                ? Array.isArray(disabledDates)
                    ? disabledDates
                    : [disabledDates]
                : []),
            ...(isDateDisabled ? [isDateDisabled] : []),
        ]
        const accessibleName =
            ariaLabel ??
            (selectedDate
                ? `Choose transaction date: ${format(selectedDate, 'PPPP', { locale })}`
                : 'Choose transaction date')

        return (
            <FormField
                id={id}
                label={label}
                description={description}
                error={error}
                required={required}
                disabled={disabled}
                className={cn(
                    fieldClassName,
                    presentation === 'transaction' && 'border-b border-border/60 pb-1',
                )}
                aria-describedby={ariaDescribedBy}
                aria-invalid={ariaInvalid}
                aria-label={accessibleName}
                aria-labelledby={ariaLabelledBy}
            >
                {(controlProps) => {
                    const describedBy = mergeDescribedBy(
                        controlProps['aria-describedby'],
                        controlProps.required ? `${id}-required` : undefined,
                    )

                    return (
                        <>
                            <div
                                className={cn(
                                    'flex min-w-0 items-center gap-1',
                                    presentation === 'transaction' && '-mx-1',
                                )}
                            >
                                <Button
                                    type="button"
                                    variant="link"
                                    icon
                                    className="size-11"
                                    disabled={
                                        controlProps.disabled || isDateDisabled?.(previousDate)
                                    }
                                    aria-label="Previous day"
                                    onBlur={onBlur}
                                    onClick={() => onSelect(previousDate)}
                                >
                                    <ChevronLeft aria-hidden="true" />
                                </Button>
                                <DatePicker
                                    ref={ref}
                                    id={controlProps.id}
                                    date={selectedDate}
                                    onSelect={onSelect}
                                    onBlur={onBlur}
                                    disabled={controlProps.disabled}
                                    disabledDates={calendarDisabledDates}
                                    locale={locale}
                                    dateFormat={dateFormat}
                                    placeholder="Choose a date"
                                    aria-label={controlProps['aria-label']}
                                    aria-labelledby={controlProps['aria-labelledby']}
                                    aria-describedby={describedBy}
                                    data-invalid={
                                        isAriaInvalid(controlProps['aria-invalid']) || undefined
                                    }
                                    data-required={controlProps.required || undefined}
                                    className={cn(
                                        'h-12 min-w-0 flex-1 justify-center border-x-0 bg-transparent px-2 text-center shadow-none',
                                        presentation === 'transaction' &&
                                            'rounded-none border-t-0 border-b-0 px-1',
                                        className,
                                    )}
                                />
                                <Button
                                    type="button"
                                    variant="link"
                                    icon
                                    className="size-11"
                                    disabled={controlProps.disabled || isDateDisabled?.(nextDate)}
                                    aria-label="Next day"
                                    onBlur={onBlur}
                                    onClick={() => onSelect(nextDate)}
                                >
                                    <ChevronRight aria-hidden="true" />
                                </Button>
                            </div>
                            {controlProps.required ? (
                                <span id={`${id}-required`} className="sr-only">
                                    Required
                                </span>
                            ) : null}
                        </>
                    )
                }}
            </FormField>
        )
    },
)

DateNavigatorField.displayName = 'DateNavigatorField'
