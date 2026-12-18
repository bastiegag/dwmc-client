import { useState } from 'react'

import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, fn, userEvent, within } from 'storybook/test'

import type { Account } from '@/features/accounts/types'
import type { SectionWithCategories } from '@/features/categories/types'
import type { TransactionFilterValues } from '@/features/transactions/types/transaction.types'

import TransactionFilters from './TransactionFilters'

const accounts: Account[] = [
    {
        id: 'account-chequing',
        name: 'Household account',
        isSystem: true,
        currentBalance: 1200,
        goal: null,
        color: 'destructive',
        icon: 'wallet',
        createdAt: '2026-10-01T00:00:00.000Z',
        updatedAt: '2026-10-01T00:00:00.000Z',
    },
]

const sections: SectionWithCategories[] = [
    {
        id: 'section-needs',
        name: 'Needs',
        color: 'destructive',
        isSystem: false,
        createdAt: '2026-10-01T00:00:00.000Z',
        updatedAt: '2026-10-01T00:00:00.000Z',
        categories: [
            {
                id: 'category-groceries',
                name: 'Groceries',
                icon: 'shopping-cart',
                sectionId: 'section-needs',
                isSystem: false,
                createdAt: '2026-10-01T00:00:00.000Z',
                updatedAt: '2026-10-01T00:00:00.000Z',
            },
        ],
    },
]

const meta = {
    title: 'Design System/Product/Transactions/Transaction Filters',
    component: TransactionFilters,
    tags: ['autodocs'],
    args: { accounts, sections, values: { search: '' }, onChange: fn() },
} satisfies Meta<typeof TransactionFilters>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}
export const SelectedFilters: Story = {
    render: (args) => {
        const ControlledStory = () => {
            const [values, setValues] = useState<TransactionFilterValues>({
                search: 'market',
                type: 'EXPENSE' as const,
                accountId: 'account-chequing',
                categoryId: 'category-groceries',
            })
            return (
                <TransactionFilters
                    {...args}
                    values={values}
                    onChange={(nextValues) => {
                        setValues(nextValues)
                        args.onChange(nextValues)
                    }}
                />
            )
        }
        return <ControlledStory />
    },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement.ownerDocument.body)
        await userEvent.click(canvas.getByRole('combobox', { name: 'Type' }))
        await userEvent.click(await canvas.findByRole('option', { name: 'Expense' }))
        await userEvent.click(canvas.getByRole('combobox', { name: 'Account' }))
        await userEvent.click(await canvas.findByRole('option', { name: 'Household account' }))
        await userEvent.clear(canvas.getByLabelText('Search'))
        await userEvent.type(canvas.getByLabelText('Search'), 'market')
        await expect(canvas.getByLabelText('Search')).toHaveValue('market')
    },
}
