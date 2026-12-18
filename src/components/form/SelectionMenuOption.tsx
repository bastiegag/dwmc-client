import { Check } from 'lucide-react'
import type { ReactNode } from 'react'

import { RadioGroupItem } from '@/components/ui/forms/RadioGroup'

import { cn } from '@/lib/utils'

type SelectionMenuOptionProps = {
    value: string
    selected: boolean
    disabled?: boolean
    onSameSelected: () => void
    onSelect: (details?: unknown) => void
    leading?: ReactNode
    children: ReactNode
}

export const SelectionMenuOption = ({
    value,
    selected,
    disabled,
    onSameSelected,
    onSelect,
    leading,
    children,
}: SelectionMenuOptionProps) => (
    <RadioGroupItem
        value={value}
        disabled={disabled}
        showIndicator={false}
        onClick={() => {
            if (selected) {
                onSameSelected()
            } else {
                onSelect(event)
            }
        }}
        onKeyDown={(event) => {
            if (event.key !== 'Enter' && event.key !== ' ') return
            event.preventDefault()
            if (selected) {
                onSameSelected()
            } else {
                onSelect(event)
            }
        }}
        className={cn(
            'h-auto min-h-11 w-full justify-start gap-3 rounded-sm border-0 bg-transparent p-0 pr-3 pl-8',
            'text-left text-sm text-foreground hover:bg-accent hover:text-accent-foreground data-checked:text-foreground',
        )}
    >
        <span className="absolute left-2 flex size-4 items-center justify-center">
            {selected ? <Check className="size-4" aria-hidden="true" /> : null}
        </span>
        {leading ? (
            <span className="shrink-0" aria-hidden="true">
                {leading}
            </span>
        ) : null}
        <span className="min-w-0 flex-1 truncate">{children}</span>
    </RadioGroupItem>
)
