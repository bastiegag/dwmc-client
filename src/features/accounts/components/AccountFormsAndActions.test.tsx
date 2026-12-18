import { within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { AccountsPage } from '@/features/accounts/pages/AccountsPage'
import type { Account } from '@/features/accounts/types/account.types'

import { formatCurrency } from '@/lib/format-currency'
import { PrimaryActionButton } from '@/shared/primary-action'
import { createAccount } from '@/test/fixtures/domain'
import { render, screen, waitFor } from '@/test/utils/render'

const createMock = vi.fn().mockResolvedValue(undefined)
const updateMock = vi.fn().mockResolvedValue(undefined)
const deleteMock = vi.fn().mockResolvedValue(undefined)

let accountsData: Account[] = []

vi.mock('@/features/accounts/hooks', () => ({
    useAccounts: () => ({ data: accountsData, isLoading: false, isError: false, error: null }),
    useAccount: (id?: string) => {
        const data = accountsData.find((account) => account.id === id)
        return {
            data,
            isSuccess: Boolean(data),
            isFetching: false,
            isError: false,
            refetch: vi.fn().mockResolvedValue({ isError: false, data }),
        }
    },
    useCreateAccount: () => ({ mutateAsync: createMock, isPending: false }),
    useUpdateAccount: () => ({ mutateAsync: updateMock, isPending: false }),
    useDeleteAccount: () => ({ mutateAsync: deleteMock, isPending: false }),
}))

describe('accounts forms and actions', () => {
    beforeEach(() => {
        accountsData = [createAccount()]
        createMock.mockReset().mockResolvedValue(undefined)
        updateMock.mockReset().mockResolvedValue(undefined)
        deleteMock.mockReset().mockResolvedValue(undefined)
        createMock.mockClear()
        updateMock.mockClear()
        deleteMock.mockClear()
    })

    it('deletes a zero-balance account only after confirmation', async () => {
        accountsData = [createAccount({ currentBalance: 0 })]
        render(<AccountsPage />)
        const user = userEvent.setup()

        await user.click(screen.getByRole('button', { name: 'Edit Checking' }))
        const editDialog = screen.getByRole('dialog', { name: 'Edit account' })
        expect(within(editDialog).queryByRole('button', { name: 'Delete' })).not.toBeInTheDocument()

        await user.click(within(editDialog).getByRole('button', { name: 'Delete account' }))
        const confirmation = await screen.findByRole('alertdialog', { name: 'Delete account?' })
        await user.click(within(confirmation).getByRole('button', { name: 'Cancel' }))
        expect(deleteMock).not.toHaveBeenCalled()

        await user.click(within(editDialog).getByRole('button', { name: 'Delete account' }))
        const reopenedConfirmation = screen.getByRole('alertdialog', { name: 'Delete account?' })
        await user.click(
            within(reopenedConfirmation).getByRole('button', { name: 'Delete account' }),
        )
        await waitFor(() => expect(deleteMock).toHaveBeenCalledWith('a1'))
        expect(screen.getByRole('button', { name: 'Edit Checking' })).toHaveFocus()
    })

    it('creates an account from the primary action', async () => {
        const user = userEvent.setup()
        render(
            <>
                <AccountsPage />
                <PrimaryActionButton />
            </>,
        )

        await user.click(screen.getByRole('button', { name: /add account/i }))
        await user.type(screen.getByRole('textbox', { name: 'Account name' }), 'Savings')
        await user.type(screen.getByRole('textbox', { name: 'Current balance' }), '250')
        await user.click(screen.getByRole('button', { name: 'Create account' }))

        await waitFor(() =>
            expect(createMock).toHaveBeenCalledWith(
                expect.objectContaining({
                    name: 'Savings',
                    currentBalance: 250,
                }),
            ),
        )
        expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    })

    it('edits an existing account with its initial values', async () => {
        const user = userEvent.setup()
        render(<AccountsPage />)

        await user.click(screen.getByRole('button', { name: 'Edit Checking' }))
        expect(screen.getByRole('heading', { name: 'Edit account' })).toBeInTheDocument()
        expect(screen.getByRole('textbox', { name: 'Account name' })).toHaveValue('Checking')
        expect(screen.getByRole('textbox', { name: 'Current balance' })).toHaveValue(
            formatCurrency(1250.75),
        )
        await user.clear(screen.getByRole('textbox', { name: 'Account name' }))
        await user.type(screen.getByRole('textbox', { name: 'Account name' }), 'Updated checking')
        await user.click(screen.getByRole('button', { name: 'Save changes' }))

        await waitFor(() =>
            expect(updateMock).toHaveBeenCalledWith(
                expect.objectContaining({
                    id: 'a1',
                    input: expect.objectContaining({ name: 'Updated checking' }),
                }),
            ),
        )
    })
})
