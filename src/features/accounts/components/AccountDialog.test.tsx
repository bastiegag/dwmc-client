import { useState } from 'react'

import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { formatCurrency } from '@/lib/format-currency'
import { createAccount } from '@/test/fixtures/domain'
import { server } from '@/test/mocks/server'
import { render, screen, waitFor, within } from '@/test/utils/render'

import { AccountDialog } from './AccountDialog'

const editValues = {
    name: 'Checking',
    currentBalance: 1000,
    goal: 5000,
    color: 'secondary' as const,
    icon: 'landmark' as const,
}

const ControlledAccountDialog = () => {
    const [open, setOpen] = useState(false)

    return (
        <>
            <button type="button" onClick={() => setOpen(true)}>
                Open account dialog
            </button>
            <AccountDialog open={open} mode="create" onOpenChange={setOpen} onSubmit={vi.fn()} />
        </>
    )
}

describe('AccountDialog', () => {
    beforeEach(() => {
        vi.stubEnv('VITE_API_URL', 'http://localhost:8787')
    })

    it('restores focus to its opener after closing', async () => {
        const user = userEvent.setup()
        render(<ControlledAccountDialog />)

        const opener = screen.getByRole('button', { name: 'Open account dialog' })
        await user.click(opener)
        expect(screen.getByRole('dialog', { name: 'Create account' })).toBeInTheDocument()
        expect(screen.getByRole('textbox', { name: 'Current balance' })).toBeInTheDocument()

        await user.click(screen.getByRole('button', { name: 'Close account dialog' }))

        await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
        expect(opener).toHaveFocus()
    })

    it('submits a manual balance edit through the regular account form', async () => {
        const user = userEvent.setup()
        const onSubmit = vi.fn()
        const account = createAccount({ currentBalance: 1000 })
        server.use(
            http.get(`http://localhost:8787/accounts/${account.id}`, () =>
                HttpResponse.json({ data: account }),
            ),
        )
        render(
            <AccountDialog
                open
                mode="edit"
                account={account}
                initialValues={editValues}
                onOpenChange={vi.fn()}
                onSubmit={onSubmit}
            />,
        )

        const balance = await screen.findByRole('textbox', { name: 'Current balance' })
        await user.clear(balance)
        await user.type(balance, '-250.75')
        await user.click(screen.getByRole('button', { name: 'Save changes' }))

        await waitFor(() =>
            expect(onSubmit).toHaveBeenCalledWith(
                expect.objectContaining({ currentBalance: -250.75 }),
            ),
        )
    })

    it('uses the latest fetched balance and omits it from metadata-only updates', async () => {
        const user = userEvent.setup()
        const onSubmit = vi.fn()
        const account = createAccount({ currentBalance: 1000 })
        server.use(
            http.get(`http://localhost:8787/accounts/${account.id}`, () =>
                HttpResponse.json({ data: { ...account, currentBalance: 1250 } }),
            ),
        )
        render(
            <AccountDialog
                open
                mode="edit"
                account={account}
                initialValues={editValues}
                onOpenChange={vi.fn()}
                onSubmit={onSubmit}
            />,
        )

        const name = screen.getByRole('textbox', { name: 'Account name' })
        await user.clear(name)
        await user.type(name, 'Updated checking')
        const balance = screen.getByRole('textbox', { name: 'Current balance' })
        await waitFor(() => expect(balance).toHaveValue(formatCurrency(1250)))
        await user.click(screen.getByRole('button', { name: 'Save changes' }))

        await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1))
        expect(onSubmit.mock.calls[0]?.[0]).toMatchObject({ name: 'Updated checking' })
        expect(onSubmit.mock.calls[0]?.[0]).not.toHaveProperty('currentBalance')
    })

    it.each([0, 250, -250])(
        'allows editing a default account with balance %s without exposing deletion UI',
        async (currentBalance) => {
            const user = userEvent.setup()
            const account = createAccount({
                isSystem: true,
                name: 'Household account',
                currentBalance,
            })
            const onSubmit = vi.fn()
            const onDelete = vi.fn()
            server.use(
                http.get(`http://localhost:8787/accounts/${account.id}`, () =>
                    HttpResponse.json({ data: account }),
                ),
            )
            render(
                <AccountDialog
                    open
                    mode="edit"
                    account={account}
                    initialValues={{ ...editValues, name: account.name, currentBalance }}
                    onOpenChange={vi.fn()}
                    onSubmit={onSubmit}
                    onDelete={onDelete}
                />,
            )

            expect(
                await screen.findByText(
                    'This is your default account. It can be edited but cannot be deleted.',
                ),
            ).toBeInTheDocument()
            expect(screen.getByRole('textbox', { name: 'Account name' })).toBeEnabled()
            expect(screen.queryByRole('button', { name: 'Delete account' })).not.toBeInTheDocument()
            expect(screen.queryByText(/checking the latest saved balance/i)).not.toBeInTheDocument()
            expect(
                screen.queryByText(/balance must be zero before deleting/i),
            ).not.toBeInTheDocument()
            expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()

            const name = screen.getByRole('textbox', { name: 'Account name' })
            await user.clear(name)
            await user.type(name, 'Renamed household account')
            await user.click(screen.getByRole('button', { name: 'Save changes' }))
            await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1))
            expect(onDelete).not.toHaveBeenCalled()
        },
    )

    it('does not close while a save is pending', async () => {
        const user = userEvent.setup()
        const onOpenChange = vi.fn()
        render(
            <AccountDialog
                open
                mode="create"
                isPending
                onOpenChange={onOpenChange}
                onSubmit={vi.fn()}
            />,
        )

        expect(screen.getByRole('button', { name: 'Close account dialog' })).toBeDisabled()
        await user.keyboard('{Escape}')

        expect(onOpenChange).not.toHaveBeenCalled()
        expect(screen.getByRole('dialog', { name: 'Create account' })).toBeInTheDocument()
    })

    it('keeps delete confirmation in the edit flow', async () => {
        const user = userEvent.setup()
        const onDelete = vi.fn()
        const account = createAccount({ currentBalance: 0 })
        server.use(
            http.get(`http://localhost:8787/accounts/${account.id}`, () =>
                HttpResponse.json({ data: account }),
            ),
        )
        render(
            <AccountDialog
                open
                mode="edit"
                account={account}
                initialValues={editValues}
                onOpenChange={vi.fn()}
                onSubmit={vi.fn()}
                onDelete={onDelete}
            />,
        )

        await user.click(screen.getByRole('button', { name: 'Delete account' }))
        const confirmation = screen.getByRole('alertdialog', { name: 'Delete account?' })
        await user.click(within(confirmation).getByRole('button', { name: 'Cancel' }))
        expect(onDelete).not.toHaveBeenCalled()

        await user.click(screen.getByRole('button', { name: 'Delete account' }))
        await user.click(
            within(screen.getByRole('alertdialog', { name: 'Delete account?' })).getByRole(
                'button',
                { name: 'Delete account' },
            ),
        )
        await waitFor(() => expect(onDelete).toHaveBeenCalledTimes(1))
    })
})
