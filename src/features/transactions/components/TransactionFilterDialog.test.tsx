import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { axe } from 'vitest-axe'

import type { TransactionFilterValues } from '@/features/transactions/types/transaction.types'

import { render, screen } from '@/test/utils/render'

import TransactionFilterDialog from './TransactionFilterDialog'

const renderDialog = ({
    filters = { search: '' },
    onApply = vi.fn(),
    onOpenChange = vi.fn(),
}: {
    filters?: TransactionFilterValues
    onApply?: (filters: TransactionFilterValues) => void
    onOpenChange?: (open: boolean) => void
} = {}) =>
    render(
        <TransactionFilterDialog
            open
            filters={filters}
            accounts={[]}
            sections={[]}
            onOpenChange={onOpenChange}
            onApply={onApply}
        />,
    )

describe('TransactionFilterDialog', () => {
    it('renders transaction filters directly without month or year controls', () => {
        renderDialog()

        expect(screen.getByRole('dialog', { name: 'Filters' })).toBeInTheDocument()
        expect(screen.getByRole('combobox', { name: 'Type' })).toBeInTheDocument()
        expect(screen.getByRole('combobox', { name: 'Account' })).toBeInTheDocument()
        expect(screen.getByRole('combobox', { name: 'Category' })).toBeInTheDocument()
        expect(screen.getByLabelText('Search')).toBeInTheDocument()
        expect(screen.queryByLabelText('Month')).not.toBeInTheDocument()
        expect(screen.queryByLabelText('Year')).not.toBeInTheDocument()
        expect(screen.queryByRole('tab')).not.toBeInTheDocument()
        expect(screen.queryByRole('button', { name: 'Previous month' })).not.toBeInTheDocument()
        expect(screen.queryByRole('button', { name: 'Next month' })).not.toBeInTheDocument()
    })

    it('initializes draft fields from the applied filters', () => {
        renderDialog({
            filters: { search: 'market', type: 'EXPENSE', accountId: 'account-1' },
        })

        expect(screen.getByLabelText('Search')).toHaveValue('market')
        expect(screen.getByRole('combobox', { name: 'Type' })).toHaveTextContent('Expense')
    })

    it('applies normalized filter drafts without a month value', async () => {
        const user = userEvent.setup()
        const onApply = vi.fn()
        renderDialog({ onApply })

        await user.click(screen.getByRole('combobox', { name: 'Type' }))
        await user.click(await screen.findByRole('option', { name: 'Income' }))
        await user.type(screen.getByLabelText('Search'), ' coffee ')

        expect(onApply).not.toHaveBeenCalled()
        await user.click(screen.getByRole('button', { name: 'Apply' }))

        expect(onApply).toHaveBeenCalledWith({ search: 'coffee', type: 'INCOME' })
    })

    it('resets draft filters and applies the reset only after Apply', async () => {
        const user = userEvent.setup()
        const onApply = vi.fn()
        renderDialog({
            filters: { search: 'market', type: 'EXPENSE' },
            onApply,
        })

        await user.click(screen.getByRole('button', { name: 'Reset' }))

        expect(screen.getByLabelText('Search')).toHaveValue('')
        expect(screen.getByRole('combobox', { name: 'Type' })).toHaveTextContent('All')
        expect(onApply).not.toHaveBeenCalled()

        await user.click(screen.getByRole('button', { name: 'Apply' }))
        expect(onApply).toHaveBeenCalledWith({ search: '' })
    })

    it('discards draft changes when cancelled', async () => {
        const user = userEvent.setup()
        const onApply = vi.fn()
        const onOpenChange = vi.fn()
        renderDialog({
            filters: { search: 'market', type: 'EXPENSE' },
            onApply,
            onOpenChange,
        })

        await user.click(screen.getByRole('button', { name: 'Reset' }))
        await user.click(screen.getByRole('button', { name: 'Cancel' }))

        expect(onApply).not.toHaveBeenCalled()
        expect(onOpenChange).toHaveBeenCalledWith(false)
    })

    it('has no accessibility violations', async () => {
        renderDialog()

        expect((await axe(document.body)).violations).toHaveLength(0)
    })
})
