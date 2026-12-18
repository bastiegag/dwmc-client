import { useState } from 'react'

import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'

import type { Account } from '@/features/accounts/types/account.types'
import TransactionFilters from '@/features/transactions/components/TransactionFilters'
import type { TransactionFilterValues } from '@/features/transactions/types/transaction.types'

import { mockMatchMedia } from '@/test/utils/mock-match-media'
import { render, screen, waitFor } from '@/test/utils/render'

const checkingAccount: Account = {
    id: 'account-1',
    name: 'Checking',
    isSystem: false,
    currentBalance: 0,
    goal: null,
    color: 'primary',
    icon: 'wallet',
    createdAt: '',
    updatedAt: '',
}

const ControlledFilters = ({
    onChange,
    initialValues = { search: '' },
}: {
    onChange: (filters: TransactionFilterValues) => void
    initialValues?: TransactionFilterValues
}) => {
    const [values, setValues] = useState(initialValues)
    return (
        <TransactionFilters
            accounts={[]}
            sections={[]}
            values={values}
            onChange={(nextValues) => {
                setValues(nextValues)
                onChange(nextValues)
            }}
        />
    )
}

const chooseOption = async (
    user: ReturnType<typeof userEvent.setup>,
    label: string,
    value: string,
) => {
    await user.click(screen.getByRole('combobox', { name: label }))
    await user.click(await screen.findByRole('option', { name: value }))
}

describe('TransactionFilters', () => {
    it('receives and changes its controlled filter values', async () => {
        const user = userEvent.setup()
        const onChange = vi.fn()

        render(
            <ControlledFilters
                initialValues={{ search: '', type: 'EXPENSE', accountId: 'account-1' }}
                onChange={onChange}
            />,
        )

        expect(screen.getByRole('combobox', { name: 'Type' })).toHaveTextContent('Expense')
        expect(screen.getByRole('combobox', { name: 'Account' })).toHaveTextContent('account-1')

        await chooseOption(user, 'Type', 'Income')
        await user.type(screen.getByLabelText('Search'), 'groceries')

        await waitFor(() => {
            expect(onChange).toHaveBeenLastCalledWith({
                search: 'groceries',
                type: 'INCOME',
                accountId: 'account-1',
            })
        })
    })

    it('updates search immediately without a debounce', async () => {
        const user = userEvent.setup()
        const onChange = vi.fn()

        render(<ControlledFilters onChange={onChange} />)

        await user.type(screen.getByLabelText('Search'), 'coffee')

        expect(onChange).toHaveBeenLastCalledWith({ search: 'coffee' })
        expect(screen.getByLabelText('Search')).toHaveValue('coffee')
    })

    it('keeps grouped category options and clears one selected filter when All is chosen', async () => {
        const user = userEvent.setup()
        const onChange = vi.fn()

        render(
            <TransactionFilters
                accounts={[]}
                sections={[
                    {
                        id: 'section-1',
                        name: 'Living',
                        color: 'primary',
                        isSystem: false,
                        createdAt: '',
                        updatedAt: '',
                        categories: [
                            {
                                id: 'category-1',
                                name: 'Groceries',
                                icon: 'shopping-cart',
                                sectionId: 'section-1',
                                isSystem: false,
                                createdAt: '',
                                updatedAt: '',
                            },
                        ],
                    },
                ]}
                values={{ search: '', categoryId: 'category-1' }}
                onChange={onChange}
            />,
        )

        expect(screen.getByRole('combobox', { name: 'Category' })).toHaveTextContent('Groceries')
        await chooseOption(user, 'Category', 'All categories')

        expect(onChange).toHaveBeenCalledWith({ search: '' })
    })

    it('shows finance badges in account and category filters without changing All semantics', async () => {
        const restoreMatchMedia = mockMatchMedia(false)
        const user = userEvent.setup()
        render(
            <TransactionFilters
                accounts={[checkingAccount]}
                sections={[
                    {
                        id: 'section-1',
                        name: 'Living',
                        color: 'primary',
                        isSystem: false,
                        createdAt: '',
                        updatedAt: '',
                        categories: [
                            {
                                id: 'category-1',
                                name: 'Groceries',
                                icon: 'shopping-cart',
                                sectionId: 'section-1',
                                isSystem: false,
                                createdAt: '',
                                updatedAt: '',
                            },
                        ],
                    },
                ]}
                values={{ search: '', accountId: 'account-1', categoryId: 'category-1' }}
                onChange={() => undefined}
            />,
        )

        const accountTrigger = screen.getByRole('combobox', { name: 'Account' })
        expect(accountTrigger.querySelector('.lucide-wallet')).toBeInTheDocument()
        await user.click(accountTrigger)
        const accountOption = await screen.findByRole('option', { name: 'Checking' })
        expect(accountOption.querySelector('.lucide-wallet')).toBeInTheDocument()
        expect(accountOption.querySelector('.rounded-xl')).toHaveClass('bg-primary')
        expect(
            screen.getByRole('option', { name: 'All accounts' }).querySelector('.rounded-xl'),
        ).not.toBeInTheDocument()

        await user.keyboard('{Escape}')
        const categoryTrigger = screen.getByRole('combobox', { name: 'Category' })
        expect(categoryTrigger.querySelector('.lucide-shopping-cart')).toBeInTheDocument()
        await user.click(categoryTrigger)
        const categoryOption = await screen.findByRole('option', { name: 'Groceries' })
        expect(categoryOption.querySelector('.lucide-shopping-cart')).toBeInTheDocument()
        expect(categoryOption.querySelector('.rounded-full')).toHaveClass('bg-primary')
        restoreMatchMedia()
    })
})
