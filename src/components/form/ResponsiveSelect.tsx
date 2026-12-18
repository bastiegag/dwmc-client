import {
    type AriaAttributes,
    type ComponentPropsWithoutRef,
    type ComponentRef,
    type FocusEventHandler,
    forwardRef,
    type ReactNode,
    useEffect,
    useRef,
    useState,
} from 'react'

import {
    Select,
    SelectContent,
    type SelectContentProps,
    SelectGroup,
    SelectGroupLabel,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui'
import { RadioGroup } from '@/components/ui/forms/RadioGroup'
import { SelectionDrawer } from '@/components/ui/overlays/SelectionDrawer'

import { cn } from '@/lib/utils'
import { useIsMobile } from '@/shared/media/use-is-mobile'

import { isAriaInvalid } from './fieldUtils'
import { SelectionFieldRow } from './SelectionFieldRow'
import { SelectionMenuOption } from './SelectionMenuOption'

export type ResponsiveSelectOption = {
    value: string
    label: ReactNode
    disabled?: boolean
    leading?: ReactNode
    selectedLeading?: ReactNode
    textValue?: string
    searchText?: string
}

export type ResponsiveSelectGroup = {
    label: ReactNode
    options: ResponsiveSelectOption[]
    searchText?: string
}

export type ResponsiveSelectSearch = {
    label: string
    placeholder?: string
}

export type ResponsiveSelectProps = Omit<
    ComponentPropsWithoutRef<typeof Select>,
    'children' | 'value' | 'defaultValue' | 'onValueChange' | 'disabled' | 'required'
> &
    Pick<
        AriaAttributes,
        'aria-describedby' | 'aria-invalid' | 'aria-label' | 'aria-labelledby' | 'aria-required'
    > & {
        id: string
        label: string
        value?: string | null
        defaultValue?: string
        onValueChange?: (value: string, ...details: unknown[]) => void
        onBlur?: FocusEventHandler<HTMLButtonElement>
        placeholder?: string
        valueLabel?: ReactNode
        options?: ResponsiveSelectOption[]
        groups?: ResponsiveSelectGroup[]
        mobileOptions?: ResponsiveSelectOption[]
        search?: ResponsiveSelectSearch
        searchable?: boolean
        disabled?: boolean
        required?: boolean
        leading?: ReactNode
        title?: string
        className?: string
        contentProps?: Omit<SelectContentProps, 'children'>
        children?: ReactNode
    }

const getNodeText = (node: ReactNode): string => {
    if (node == null || typeof node === 'boolean') return ''
    if (typeof node === 'string' || typeof node === 'number') return String(node)
    if (Array.isArray(node)) return node.map(getNodeText).join('')
    return ''
}

export const ResponsiveSelect = forwardRef<
    ComponentRef<typeof SelectTrigger>,
    ResponsiveSelectProps
>(
    (
        {
            id,
            label,
            value,
            defaultValue,
            onValueChange,
            onBlur,
            placeholder = 'Select an option',
            valueLabel,
            options = [],
            groups = [],
            mobileOptions,
            search,
            searchable,
            disabled,
            required,
            'aria-describedby': ariaDescribedBy,
            'aria-invalid': ariaInvalid,
            'aria-label': ariaLabel,
            'aria-labelledby': ariaLabelledBy,
            'aria-required': ariaRequired,
            leading,
            title,
            className,
            contentProps,
            children,
            ...selectProps
        },
        ref,
    ) => {
        const isMobile = useIsMobile()
        const [open, setOpen] = useState(false)
        const [searchValue, setSearchValue] = useState('')
        const [uncontrolledValue, setUncontrolledValue] = useState(defaultValue)
        const selectedValue = value !== undefined ? value : uncontrolledValue
        const [pendingValue, setPendingValue] = useState(selectedValue ?? '')
        const pendingDetailsRef = useRef<unknown[]>([])
        useEffect(() => {
            if (searchable === false) setSearchValue('')
        }, [searchable])
        const allOptions = [...options, ...groups.flatMap((group) => group.options)]
        const selectedOption = allOptions.find((option) => option.value === selectedValue)
        const selectedLabel = valueLabel ?? selectedOption?.label
        const displayValue = selectedLabel ?? placeholder
        const accessibleValue = getNodeText(displayValue) || placeholder
        const drawerOptions = mobileOptions ?? allOptions
        const query = searchValue.trim().toLocaleLowerCase()
        const matchesOption = (option: ResponsiveSelectOption) =>
            `${option.textValue ?? getNodeText(option.label)} ${option.searchText ?? ''}`
                .toLocaleLowerCase()
                .includes(query)
        const visibleOptions = (optionsToFilter: ResponsiveSelectOption[]) =>
            query ? optionsToFilter.filter(matchesOption) : optionsToFilter
        const visibleDrawerOptions = visibleOptions(groups.length > 0 ? options : drawerOptions)
        const visibleGroups = groups
            .map((group) => {
                const groupMatches = query
                    ? `${getNodeText(group.label)} ${group.searchText ?? ''}`
                          .toLocaleLowerCase()
                          .includes(query)
                    : false

                return {
                    ...group,
                    options: groupMatches ? group.options : visibleOptions(group.options),
                }
            })
            .filter((group) => group.options.length > 0)
        const hasDrawerResults = visibleDrawerOptions.length > 0 || visibleGroups.length > 0
        const selectedLeading =
            selectedOption?.selectedLeading ?? selectedOption?.leading ?? leading
        const hasLeadingOptions = allOptions.some(
            (option) => option.leading || option.selectedLeading,
        )
        const searchConfig =
            searchable === false
                ? undefined
                : (search ??
                  (searchable
                      ? {
                            label: `Search ${label.toLocaleLowerCase()}`,
                        }
                      : undefined))

        const handleValueChange = (nextValue: unknown, ...details: unknown[]) => {
            if (typeof nextValue !== 'string') return
            if (value === undefined) setUncontrolledValue(nextValue)
            onValueChange?.(nextValue, ...details)
            setOpen(false)
            setSearchValue('')
        }

        const handleMobileValueChange = (nextValue: string, ...details: unknown[]) => {
            pendingDetailsRef.current = details
            setPendingValue(nextValue)
        }

        const handleMobileOptionSelect = (nextValue: string, details?: unknown) => {
            if (nextValue === selectedValue) {
                setOpen(false)
                return
            }

            handleValueChange(
                nextValue,
                ...(details === undefined ? pendingDetailsRef.current : [details]),
            )
        }

        if (isMobile) {
            return (
                <SelectionDrawer
                    open={open}
                    onOpenChange={(nextOpen) => {
                        setOpen(nextOpen)
                        if (nextOpen) setPendingValue(selectedValue ?? '')
                        if (!nextOpen) setSearchValue('')
                    }}
                    title={title ?? `Select ${label.toLocaleLowerCase()}`}
                    search={
                        searchConfig
                            ? {
                                  ...searchConfig,
                                  value: searchValue,
                                  onChange: setSearchValue,
                              }
                            : undefined
                    }
                    trigger={
                        <SelectionFieldRow
                            ref={ref}
                            id={id}
                            label={label}
                            value={displayValue}
                            ariaValueLabel={accessibleValue}
                            disabled={disabled}
                            aria-label={ariaLabel}
                            aria-labelledby={ariaLabelledBy}
                            aria-describedby={ariaDescribedBy}
                            data-invalid={isAriaInvalid(ariaInvalid) || undefined}
                            data-required={required || undefined}
                            onBlur={onBlur}
                            leading={selectedLeading}
                            className={className}
                        />
                    }
                >
                    <RadioGroup
                        aria-label={ariaLabelledBy ? undefined : (ariaLabel ?? label)}
                        aria-labelledby={ariaLabelledBy}
                        aria-describedby={ariaDescribedBy}
                        aria-invalid={ariaInvalid}
                        aria-required={required ? true : ariaRequired}
                        value={pendingValue}
                        onValueChange={handleMobileValueChange}
                        className="gap-0"
                    >
                        {visibleDrawerOptions.map((option) => (
                            <SelectionMenuOption
                                key={option.value}
                                value={option.value}
                                selected={option.value === selectedValue}
                                disabled={option.disabled}
                                leading={option.leading}
                                onSameSelected={() => setOpen(false)}
                                onSelect={(details) =>
                                    handleMobileOptionSelect(option.value, details)
                                }
                            >
                                {option.textValue ?? option.label}
                            </SelectionMenuOption>
                        ))}
                        {visibleGroups.map((group, index) => (
                            <div key={index} className="space-y-2">
                                <p className="px-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                                    {group.label}
                                </p>
                                {group.options.map((option) => (
                                    <SelectionMenuOption
                                        key={option.value}
                                        value={option.value}
                                        selected={option.value === selectedValue}
                                        disabled={option.disabled}
                                        leading={option.leading}
                                        onSameSelected={() => setOpen(false)}
                                        onSelect={(details) =>
                                            handleMobileOptionSelect(option.value, details)
                                        }
                                    >
                                        {option.textValue ?? option.label}
                                    </SelectionMenuOption>
                                ))}
                            </div>
                        ))}
                        {!hasDrawerResults ? (
                            <p className="py-8 text-center text-sm text-muted-foreground">
                                {query ? 'No options match your search.' : 'No options available.'}
                            </p>
                        ) : null}
                    </RadioGroup>
                </SelectionDrawer>
            )
        }

        return (
            <Select
                {...selectProps}
                value={value}
                defaultValue={defaultValue}
                onValueChange={handleValueChange}
                required={required}
                disabled={disabled}
            >
                <SelectTrigger
                    ref={ref}
                    id={id}
                    aria-label={ariaLabel}
                    aria-labelledby={ariaLabelledBy}
                    aria-invalid={ariaInvalid}
                    aria-required={required ? true : ariaRequired}
                    aria-describedby={ariaDescribedBy}
                    data-invalid={isAriaInvalid(ariaInvalid) || undefined}
                    onBlur={onBlur}
                    className={cn(hasLeadingOptions && 'h-14', className)}
                >
                    <SelectValue placeholder={placeholder}>
                        {selectedLabel !== undefined ? (
                            <span className="flex min-w-0 items-center gap-3">
                                {selectedLeading ? (
                                    <span className="shrink-0" aria-hidden="true">
                                        {selectedLeading}
                                    </span>
                                ) : null}
                                <span className="min-w-0 truncate">{selectedLabel}</span>
                            </span>
                        ) : undefined}
                    </SelectValue>
                </SelectTrigger>
                <SelectContent {...contentProps}>
                    {children ?? (
                        <>
                            {options.map((option) => (
                                <SelectItem
                                    key={option.value}
                                    value={option.value}
                                    disabled={option.disabled}
                                    label={option.textValue}
                                    leading={option.leading}
                                >
                                    {option.label}
                                </SelectItem>
                            ))}
                            {groups.map((group, index) => (
                                <SelectGroup key={index}>
                                    <SelectGroupLabel>{group.label}</SelectGroupLabel>
                                    {group.options.map((option) => (
                                        <SelectItem
                                            key={option.value}
                                            value={option.value}
                                            disabled={option.disabled}
                                            label={option.textValue}
                                            leading={option.leading}
                                        >
                                            {option.label}
                                        </SelectItem>
                                    ))}
                                </SelectGroup>
                            ))}
                        </>
                    )}
                </SelectContent>
            </Select>
        )
    },
)

ResponsiveSelect.displayName = 'ResponsiveSelect'
