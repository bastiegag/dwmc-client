import { type ComponentRef, type FocusEventHandler, forwardRef, useState } from 'react'
import type { Matcher } from 'react-day-picker'

import { format, type Locale } from 'date-fns'
import { enCA } from 'date-fns/locale'
import { CalendarIcon } from 'lucide-react'

import { cn } from '@/lib/utils'
import { useIsMobile } from '@/shared/media/use-is-mobile'

import { Calendar } from '../data-display/Calendar'
import { Popover, PopoverContent, PopoverTrigger } from '../overlays/Popover'
import { SelectionDrawer } from '../overlays/SelectionDrawer'

export interface DatePickerProps {
    date?: Date
    onSelect: (date: Date | undefined) => void
    placeholder?: string
    disabled?: boolean
    disabledDates?: Matcher | Matcher[]
    locale?: Locale
    dateFormat?: string
    id?: string
    className?: string
    onBlur?: FocusEventHandler<HTMLButtonElement>
    'aria-label'?: string
    'aria-invalid'?: boolean | 'grammar' | 'spelling'
    'aria-labelledby'?: string
    'aria-describedby'?: string
    'data-invalid'?: boolean
    'data-required'?: boolean
}

export const DatePicker = forwardRef<ComponentRef<typeof PopoverTrigger>, DatePickerProps>(
    (
        {
            date,
            onSelect,
            placeholder = 'Pick a date',
            disabled = false,
            disabledDates,
            locale = enCA,
            dateFormat = 'PPP',
            id,
            className,
            onBlur,
            'aria-label': ariaLabel,
            'aria-invalid': ariaInvalid,
            'aria-labelledby': ariaLabelledBy,
            'aria-describedby': ariaDescribedBy,
            'data-invalid': dataInvalid,
            'data-required': dataRequired,
        },
        ref,
    ) => {
        const [open, setOpen] = useState(false)
        const isMobile = useIsMobile()
        const setTriggerRef = (node: HTMLButtonElement | null) => {
            if (typeof ref === 'function') {
                ref(node)
            } else if (ref) {
                ref.current = node
            }
        }

        const handleSelect = (selected: Date | undefined) => {
            onSelect(selected)

            if (selected) {
                setOpen(false)
            }
        }

        const trigger = (
            <button
                ref={setTriggerRef}
                id={id}
                type="button"
                disabled={disabled}
                aria-label={ariaLabel}
                aria-labelledby={ariaLabelledBy}
                aria-describedby={ariaDescribedBy}
                data-invalid={dataInvalid || Boolean(ariaInvalid) || undefined}
                data-required={dataRequired}
                onBlur={onBlur}
                className={cn(
                    'flex h-10 w-full items-center gap-2',
                    'rounded-md border border-input',
                    'bg-card px-3 py-2 text-left text-sm',
                    'cursor-pointer transition-colors motion-reduce:transition-none',
                    'hover:bg-accent/50',
                    'focus-visible:outline-none',
                    'focus-visible:ring-2 focus-visible:ring-ring',
                    'focus-visible:ring-offset-2',
                    'focus-visible:ring-offset-background',
                    'disabled:cursor-not-allowed',
                    'disabled:opacity-50',
                    date ? 'text-foreground' : 'text-muted-foreground',
                    className,
                )}
            >
                <CalendarIcon className="size-4 shrink-0" aria-hidden="true" />
                <span className="truncate">
                    {date ? format(date, dateFormat, { locale }) : placeholder}
                </span>
            </button>
        )
        const calendar = (
            <Calendar
                mode="single"
                selected={date}
                onSelect={handleSelect}
                disabled={disabledDates}
                locale={locale}
                defaultMonth={date}
            />
        )

        if (isMobile) {
            return (
                <SelectionDrawer
                    open={open}
                    onOpenChange={setOpen}
                    title="Choose date"
                    trigger={trigger}
                    className="lg:max-w-md"
                >
                    {calendar}
                </SelectionDrawer>
            )
        }

        return (
            <Popover open={open} onOpenChange={setOpen}>
                <PopoverTrigger render={trigger} />

                <PopoverContent align="start" className="w-auto p-0">
                    {calendar}
                </PopoverContent>
            </Popover>
        )
    },
)

DatePicker.displayName = 'DatePicker'
