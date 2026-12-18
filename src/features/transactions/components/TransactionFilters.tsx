import { FormField, SelectField } from '@/components/form'
import { FinanceIcon, Input } from '@/components/ui'

import type { Account } from '@/features/accounts/types'
import type { SectionWithCategories } from '@/features/categories/types'
import type {
    TransactionFilterValues,
    TransactionType,
} from '@/features/transactions/types/transaction.types'

const ALL_FILTERS_VALUE = '__all__'

const isTransactionType = (value: string): value is TransactionType =>
    value === 'INCOME' || value === 'EXPENSE' || value === 'TRANSFER'

type TransactionFiltersProps = {
    accounts: Account[]
    sections: SectionWithCategories[]
    values: TransactionFilterValues
    onChange: (filters: TransactionFilterValues) => void
}

export const TransactionFilters = ({
    accounts,
    sections,
    values,
    onChange,
}: TransactionFiltersProps) => {
    const selectedType = values.type && isTransactionType(values.type) ? values.type : undefined
    const removeFilter = (key: 'type' | 'accountId' | 'categoryId') => {
        const nextValues = { ...values }
        delete nextValues[key]
        onChange(nextValues)
    }

    return (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <SelectField
                id="filter-type"
                label="Type"
                placeholder="All"
                value={selectedType ?? ALL_FILTERS_VALUE}
                onValueChange={(value) => {
                    if (value === ALL_FILTERS_VALUE) return removeFilter('type')
                    if (typeof value === 'string' && isTransactionType(value))
                        onChange({ ...values, type: value })
                }}
                options={[
                    { value: ALL_FILTERS_VALUE, label: 'All' },
                    { value: 'INCOME', label: 'Income' },
                    { value: 'EXPENSE', label: 'Expense' },
                    { value: 'TRANSFER', label: 'Transfer' },
                ]}
            />

            <SelectField
                id="filter-account"
                label="Account"
                placeholder="All accounts"
                value={values.accountId ?? ALL_FILTERS_VALUE}
                onValueChange={(value) => {
                    if (typeof value !== 'string') return
                    if (value === ALL_FILTERS_VALUE) return removeFilter('accountId')
                    onChange({ ...values, accountId: value })
                }}
                search={{ label: 'Search accounts' }}
                options={[
                    { value: ALL_FILTERS_VALUE, label: 'All accounts' },
                    ...accounts.map((account) => {
                        const textValue = account.name

                        return {
                            value: account.id,
                            label: textValue,
                            textValue,
                            leading: (
                                <FinanceIcon
                                    icon={account.icon}
                                    color={account.color}
                                    shape="rounded"
                                />
                            ),
                            selectedLeading: (
                                <FinanceIcon
                                    icon={account.icon}
                                    color={account.color}
                                    shape="rounded"
                                />
                            ),
                        }
                    }),
                ]}
            />

            <SelectField
                id="filter-category"
                label="Category"
                placeholder="All categories"
                value={values.categoryId ?? ALL_FILTERS_VALUE}
                onValueChange={(value) => {
                    if (typeof value !== 'string') return
                    if (value === ALL_FILTERS_VALUE) return removeFilter('categoryId')
                    onChange({ ...values, categoryId: value })
                }}
                search={{ label: 'Search categories' }}
                options={[{ value: ALL_FILTERS_VALUE, label: 'All categories' }]}
                groups={sections.map((section) => ({
                    label: section.name,
                    searchText: section.name,
                    options: section.categories.map((category) => ({
                        value: category.id,
                        label: category.name,
                        textValue: category.name,
                        searchText: `${category.name} ${section.name}`,
                        leading: <FinanceIcon icon={category.icon} color={section.color} />,
                        selectedLeading: <FinanceIcon icon={category.icon} color={section.color} />,
                    })),
                }))}
            />

            <FormField id="filter-search" label="Search">
                {(controlProps) => (
                    <div className="flex gap-2">
                        <Input
                            {...controlProps}
                            className="min-w-0 flex-1"
                            placeholder="merchant or note"
                            maxLength={120}
                            value={values.search}
                            onChange={(event) =>
                                onChange({ ...values, search: event.target.value })
                            }
                        />
                    </div>
                )}
            </FormField>
        </div>
    )
}

export default TransactionFilters
