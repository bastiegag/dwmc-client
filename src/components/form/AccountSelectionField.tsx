import { type ComponentRef, type FocusEventHandler, forwardRef, type ReactNode } from 'react'

import { FinanceIcon } from '@/components/ui'

import type { Account } from '@/features/accounts/types'

import { SelectField } from './SelectField'

type AccountSelectionOption = Pick<Account, 'id' | 'name'> & {
    icon: string
    color: string
}

export type AccountSelectionFieldProps = {
    id: string
    label: string
    name?: string
    accounts: AccountSelectionOption[]
    value: string | null
    onValueChange: (value: string | null) => void
    onBlur?: FocusEventHandler<HTMLButtonElement>
    placeholder?: string
    valueLabel?: ReactNode
    description?: string
    error?: string
    required?: boolean
    disabled?: boolean
    className?: string
    fieldClassName?: string
    searchable?: boolean
}

export const AccountSelectionField = forwardRef<
    ComponentRef<typeof SelectField>,
    AccountSelectionFieldProps
>(
    (
        {
            id,
            label,
            name,
            accounts,
            value,
            onValueChange,
            onBlur,
            placeholder = 'Select account',
            valueLabel,
            description,
            error,
            required,
            disabled,
            className,
            fieldClassName,
            searchable = true,
        },
        ref,
    ) => (
        <SelectField
            ref={ref}
            id={id}
            label={label}
            name={name}
            title="Select account"
            options={accounts.map((account) => {
                const textValue = account.name

                return {
                    value: account.id,
                    label: textValue,
                    textValue,
                    searchText: account.name,
                    leading: (
                        <FinanceIcon icon={account.icon} color={account.color} shape="rounded" />
                    ),
                    selectedLeading: (
                        <FinanceIcon icon={account.icon} color={account.color} shape="rounded" />
                    ),
                }
            })}
            search={{ label: 'Search accounts' }}
            searchable={searchable}
            value={value}
            valueLabel={valueLabel}
            onValueChange={(nextValue) => onValueChange(nextValue || null)}
            onBlur={onBlur}
            placeholder={placeholder}
            description={description}
            error={error}
            required={required}
            disabled={disabled}
            className={className}
            fieldClassName={fieldClassName}
        />
    ),
)

AccountSelectionField.displayName = 'AccountSelectionField'
