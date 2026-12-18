import { type ComponentRef, type FocusEventHandler, forwardRef } from 'react'

import { FinanceIcon } from '@/components/ui'

import type { Category, SectionWithCategories } from '@/features/categories/types'

import { SelectField } from './SelectField'

type CategorySelectionSection = Omit<SectionWithCategories, 'categories' | 'color'> & {
    color: string
    categories: (Omit<Category, 'icon'> & { icon: string })[]
}

export type CategorySelectionFieldProps = {
    id: string
    label: string
    name?: string
    sections: CategorySelectionSection[]
    value: string | null
    onValueChange: (value: string | null) => void
    onBlur?: FocusEventHandler<HTMLButtonElement>
    placeholder?: string
    description?: string
    error?: string
    required?: boolean
    disabled?: boolean
    className?: string
    fieldClassName?: string
    searchable?: boolean
}

export const CategorySelectionField = forwardRef<
    ComponentRef<typeof SelectField>,
    CategorySelectionFieldProps
>(
    (
        {
            id,
            label,
            name,
            sections,
            value,
            onValueChange,
            onBlur,
            placeholder = 'Select a category',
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
            title="Select category"
            groups={sections
                .filter((section) => section.categories.length > 0)
                .map((section) => ({
                    label: section.name,
                    searchText: section.name,
                    options: section.categories.map((category) => {
                        const textValue = category.name

                        return {
                            value: category.id,
                            label: textValue,
                            textValue,
                            searchText: `${category.name} ${section.name}`,
                            leading: <FinanceIcon icon={category.icon} color={section.color} />,
                            selectedLeading: (
                                <FinanceIcon icon={category.icon} color={section.color} />
                            ),
                        }
                    }),
                }))}
            search={{ label: 'Search categories' }}
            searchable={searchable}
            value={value}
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

CategorySelectionField.displayName = 'CategorySelectionField'
