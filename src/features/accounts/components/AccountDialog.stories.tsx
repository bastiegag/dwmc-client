import { useState } from 'react'

import type { Meta, StoryObj } from '@storybook/react-vite'
import { waitFor } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { expect, fn, userEvent, within } from 'storybook/test'

import type { AccountFormValues } from '@/features/accounts/schemas/account.schema'
import type { Account } from '@/features/accounts/types/account.types'

import { formatCurrency } from '@/lib/format-currency'

import { withAppProviders } from '../../../../.storybook/with-app-providers'
import { AccountDialog } from './AccountDialog'

const editValues: AccountFormValues = {
    name: 'Emergency savings',
    currentBalance: 4200,
    goal: 6000,
    color: 'secondary',
    icon: 'landmark',
}

const account: Account = {
    id: 'account-checking',
    name: 'Emergency savings',
    isSystem: false,
    currentBalance: 4200,
    goal: 6000,
    color: 'secondary',
    icon: 'landmark',
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
}
const zeroBalanceAccount: Account = {
    ...account,
    id: 'account-zero-balance',
    currentBalance: 0,
}
const STORYBOOK_API_URL = 'http://localhost:8787'

const meta = {
    title: 'Design System/Product/Accounts/Account Dialog',
    component: AccountDialog,
    tags: ['autodocs'],
    args: {
        open: true,
        mode: 'create',
        onOpenChange: fn(),
        onSubmit: fn(),
    },
    decorators: [withAppProviders],
    parameters: {
        msw: {
            handlers: [
                http.get(`${STORYBOOK_API_URL}/accounts/:id`, ({ params }) =>
                    HttpResponse.json({
                        data: params.id === zeroBalanceAccount.id ? zeroBalanceAccount : account,
                    }),
                ),
            ],
        },
        docs: {
            description: {
                component:
                    'Responsive account form drawer: a swipeable bottom sheet on mobile and a centered dialog on desktop. Save errors keep it open; pending saves prevent dismissal.',
            },
        },
    },
} satisfies Meta<typeof AccountDialog>

export default meta
type Story = StoryObj<typeof meta>

export const Create: Story = {
    args: {},
    parameters: { viewport: { defaultViewport: 'smallMobile' } },
}

export const Edit: Story = {
    args: { mode: 'edit', account, initialValues: editValues, onDelete: fn() },
    parameters: { viewport: { defaultViewport: 'desktop' } },
}
export const ProtectedDefaultAccount: Story = {
    args: {
        mode: 'edit',
        account: { ...account, id: 'account-default', name: 'Household account', isSystem: true },
        initialValues: { ...editValues, name: 'Household account' },
        onDelete: fn(),
    },
}

export const MobileEdit: Story = {
    args: { mode: 'edit', account, initialValues: editValues, onDelete: fn() },
    parameters: { viewport: { defaultViewport: 'smallMobile' } },
}

export const EditBalance: Story = {
    args: { mode: 'edit', account, initialValues: editValues },
    play: async () => {
        const canvas = within(document.body)
        await expect(await canvas.findByRole('textbox', { name: 'Current balance' })).toHaveValue(
            formatCurrency(4200),
        )
    },
}

export const DeleteConfirmation: Story = {
    args: {
        mode: 'edit',
        account: zeroBalanceAccount,
        initialValues: { ...editValues, currentBalance: 0 },
        onDelete: fn(),
    },
    play: async () => {
        const deleteButton = within(document.body).getByRole('button', { name: 'Delete account' })
        await waitFor(() => expect(deleteButton).toBeEnabled())
        await userEvent.click(deleteButton)
        await within(document.body).findByRole('alertdialog', { name: 'Delete account?' })
    },
}

export const DeleteError: Story = {
    args: {
        mode: 'edit',
        account: zeroBalanceAccount,
        initialValues: { ...editValues, currentBalance: 0 },
        onDelete: async () => {
            throw new Error('Delete unavailable.')
        },
    },
    play: async () => {
        const deleteButton = within(document.body).getByRole('button', { name: 'Delete account' })
        await waitFor(() => expect(deleteButton).toBeEnabled())
        await userEvent.click(deleteButton)
        const confirmation = within(document.body).getByRole('alertdialog', {
            name: 'Delete account?',
        })
        await userEvent.click(within(confirmation).getByRole('button', { name: 'Delete account' }))
        await within(confirmation).findByRole('alert')
    },
}

export const PendingDelete: Story = {
    args: {
        mode: 'edit',
        account: zeroBalanceAccount,
        initialValues: { ...editValues, currentBalance: 0 },
        onDelete: () => new Promise<void>(() => {}),
    },
    play: async () => {
        const deleteButton = within(document.body).getByRole('button', { name: 'Delete account' })
        await waitFor(() => expect(deleteButton).toBeEnabled())
        await userEvent.click(deleteButton)
        const confirmation = within(document.body).getByRole('alertdialog', {
            name: 'Delete account?',
        })
        await userEvent.click(within(confirmation).getByRole('button', { name: 'Delete account' }))
        await within(confirmation).findByRole('button', { name: 'Deleting...' })
    },
}

export const Controlled: Story = {
    render: function ControlledRender() {
        const [open, setOpen] = useState(true)

        return (
            <>
                <button type="button" onClick={() => setOpen(true)}>
                    Open account dialog
                </button>
                <AccountDialog open={open} mode="create" onOpenChange={setOpen} onSubmit={fn()} />
            </>
        )
    },
}

export const Pending: Story = {
    args: { isPending: true },
    play: async () => {
        const canvas = within(document.body)
        await userEvent.keyboard('{Escape}')
        await expect(canvas.getByRole('dialog', { name: 'Create account' })).toBeVisible()
        await expect(canvas.getByRole('button', { name: 'Close account dialog' })).toBeDisabled()
    },
}

export const SaveError: Story = {
    args: { errorMessage: 'Unable to save this account. Please try again.' },
}

export const ValidationErrors: Story = {
    args: {},
    play: async () => {
        const canvas = within(document.body)
        await userEvent.click(canvas.getByRole('button', { name: 'Create account' }))
        await canvas.findAllByRole('alert')
    },
    parameters: { viewport: { defaultViewport: 'smallMobile' } },
}
