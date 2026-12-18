import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'

import { TransactionDialog } from '@/features/transactions/components/TransactionDialog'

import { createAccount } from '@/test/fixtures/domain'
import { render, screen, waitFor, within } from '@/test/utils/render'

const initialValues = {
    type: 'EXPENSE' as const,
    amount: 84.32,
    date: '2026-10-15',
    accountId: 'a1',
    fromAccountId: null,
    toAccountId: null,
    categoryId: null,
    merchant: 'Neighbourhood Market',
    note: null,
}

describe('TransactionDialog', () => {
    it('does not close while a transaction submission is pending', async () => {
        const user = userEvent.setup()
        const onOpenChange = vi.fn()

        render(
            <TransactionDialog
                open
                mode="create"
                accounts={[createAccount()]}
                sections={[]}
                isPending
                onOpenChange={onOpenChange}
                onSubmit={vi.fn()}
            />,
        )

        const dialog = screen.getByRole('dialog', { name: 'New Transaction' })
        const closeButton = screen.getByRole('button', { name: 'Close transaction dialog' })

        expect(closeButton).toBeDisabled()
        await user.keyboard('{Escape}')

        expect(dialog).toBeInTheDocument()
        expect(onOpenChange).not.toHaveBeenCalledWith(false)
    })

    it('allows closing when no submission is pending', async () => {
        const user = userEvent.setup()
        const onOpenChange = vi.fn()

        render(
            <TransactionDialog
                open
                mode="edit"
                accounts={[createAccount()]}
                sections={[]}
                onOpenChange={onOpenChange}
                onSubmit={vi.fn()}
            />,
        )

        await user.click(screen.getByRole('button', { name: 'Close transaction dialog' }))

        expect(onOpenChange).toHaveBeenCalledWith(false)
    })

    it('hides delete in create mode and requires confirmation in edit mode', async () => {
        const user = userEvent.setup()
        const onDelete = vi.fn().mockResolvedValue(undefined)
        const onOpenChange = vi.fn()

        const { rerender } = render(
            <TransactionDialog
                open
                mode="create"
                accounts={[createAccount()]}
                sections={[]}
                onOpenChange={onOpenChange}
                onSubmit={vi.fn()}
                onDelete={onDelete}
            />,
        )
        expect(screen.queryByRole('button', { name: 'Delete transaction' })).not.toBeInTheDocument()

        rerender(
            <TransactionDialog
                open
                mode="edit"
                accounts={[createAccount()]}
                sections={[]}
                initialValues={initialValues}
                onOpenChange={onOpenChange}
                onSubmit={vi.fn()}
                onDelete={onDelete}
            />,
        )

        const deleteButton = screen.getByRole('button', { name: 'Delete transaction' })
        await user.click(deleteButton)
        const confirmation = await screen.findByRole('alertdialog', {
            name: 'Delete transaction?',
        })
        expect(onDelete).not.toHaveBeenCalled()
        await user.click(within(confirmation).getByRole('button', { name: 'Cancel' }))
        expect(onDelete).not.toHaveBeenCalled()
        expect(deleteButton).toHaveFocus()
        expect(screen.getByLabelText('Merchant (optional)')).toHaveValue('Neighbourhood Market')

        await user.click(deleteButton)
        const reopenedConfirmation = screen.getByRole('alertdialog', {
            name: 'Delete transaction?',
        })
        await user.click(
            within(reopenedConfirmation).getByRole('button', { name: 'Delete transaction' }),
        )
        expect(onDelete).toHaveBeenCalledTimes(1)
        expect(onOpenChange).toHaveBeenCalledWith(false)
    })

    it('announces delete errors and prevents duplicate pending requests', async () => {
        const user = userEvent.setup()
        let resolveDelete: (() => void) | undefined
        const onDelete = vi.fn(
            () =>
                new Promise<void>((resolve) => {
                    resolveDelete = resolve
                }),
        )

        render(
            <TransactionDialog
                open
                mode="edit"
                accounts={[createAccount()]}
                sections={[]}
                initialValues={initialValues}
                onOpenChange={vi.fn()}
                onSubmit={vi.fn()}
                onDelete={onDelete}
            />,
        )

        await user.click(screen.getByRole('button', { name: 'Delete transaction' }))
        const confirmation = await screen.findByRole('alertdialog', {
            name: 'Delete transaction?',
        })
        const confirmButton = within(confirmation).getByRole('button', {
            name: 'Delete transaction',
        })
        await user.click(confirmButton)
        await waitFor(() =>
            expect(
                within(confirmation).getByRole('button', { name: 'Deleting...' }),
            ).toBeDisabled(),
        )
        await user.click(confirmButton)
        await user.keyboard('{Escape}')

        expect(onDelete).toHaveBeenCalledTimes(1)
        expect(screen.getByRole('alertdialog')).toBeInTheDocument()
        resolveDelete?.()
        await waitFor(() => expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument())
    })

    it('keeps delete failures visible for retry', async () => {
        const user = userEvent.setup()
        const onDelete = vi.fn().mockRejectedValue(new Error('Delete request failed'))

        render(
            <TransactionDialog
                open
                mode="edit"
                accounts={[createAccount()]}
                sections={[]}
                initialValues={initialValues}
                onOpenChange={vi.fn()}
                onSubmit={vi.fn()}
                onDelete={onDelete}
            />,
        )

        await user.click(screen.getByRole('button', { name: 'Delete transaction' }))
        const confirmation = await screen.findByRole('alertdialog', {
            name: 'Delete transaction?',
        })
        await user.click(within(confirmation).getByRole('button', { name: 'Delete transaction' }))
        expect(await within(confirmation).findByRole('alert')).toHaveTextContent(
            'Delete request failed',
        )
        expect(screen.getByRole('alertdialog')).toBeInTheDocument()
        await user.click(within(confirmation).getByRole('button', { name: 'Cancel' }))
        expect(screen.getByRole('dialog', { name: 'Edit transaction' })).toBeInTheDocument()
        expect(screen.getByLabelText('Merchant (optional)')).toHaveValue('Neighbourhood Market')
    })
})
