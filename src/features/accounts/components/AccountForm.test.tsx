import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'

import { AccountForm } from '@/features/accounts/components/AccountForm'
import {
    accountFormSchema,
    type AccountFormValues,
} from '@/features/accounts/schemas/account.schema'

import { formatCurrency } from '@/lib/format-currency'
import { act, render, screen } from '@/test/utils/render'

const validAccount: AccountFormValues = {
    name: 'Account',
    currentBalance: 0,
    goal: null,
    color: 'primary',
    icon: 'wallet',
}

describe('AccountForm', () => {
    it('validates required fields', async () => {
        const onSubmit = vi.fn()
        render(<AccountForm submitLabel="Create" onSubmit={onSubmit} />)

        await userEvent.setup().click(screen.getByRole('button', { name: /create/i }))

        expect(await screen.findByText(/Account name is required/i)).toBeInTheDocument()
    })

    it('accepts only shared semantic colors and finance icons', () => {
        expect(accountFormSchema.safeParse(validAccount).success).toBe(true)
        expect(accountFormSchema.safeParse({ ...validAccount, color: '#3b82f6' }).success).toBe(
            false,
        )
        expect(accountFormSchema.safeParse({ ...validAccount, icon: 'delete' }).success).toBe(false)
    })

    it.each([
        ['zero', '0'],
        ['positive', '125'],
        ['negative', '-125'],
        ['two decimal places', '-850.75'],
        ['maximum supported value', '9999999999.99'],
        ['minimum supported value', '-9999999999.99'],
    ])('accepts a %s current balance', (_label, currentBalance) => {
        expect(accountFormSchema.safeParse({ ...validAccount, currentBalance }).success).toBe(true)
    })

    it.each([
        '10000000000',
        '-10000000000',
        '9999999999.995',
        '-9999999999.995',
        '1.234',
        '-1.234',
        'NaN',
        'Infinity',
        '-Infinity',
        `1${'0'.repeat(100)}`,
        Number.NaN,
        Number.POSITIVE_INFINITY,
    ])('rejects unsupported current balance %s', (currentBalance) => {
        expect(accountFormSchema.safeParse({ ...validAccount, currentBalance }).success).toBe(false)
    })

    it.each([null, '', undefined])('treats an empty current balance %s as zero', (value) => {
        const result = accountFormSchema.safeParse({ ...validAccount, currentBalance: value })

        expect(result.success).toBe(true)
        if (result.success) expect(result.data.currentBalance).toBe(0)
    })

    it('validates an optional positive goal on every account', () => {
        const account = { ...validAccount, currentBalance: -850.75 }

        expect(accountFormSchema.safeParse({ ...account, goal: 6000 }).success).toBe(true)
        expect(accountFormSchema.safeParse({ ...account, goal: null }).success).toBe(true)
        expect(accountFormSchema.safeParse({ ...account, goal: undefined }).success).toBe(true)
        expect(accountFormSchema.safeParse({ ...account, goal: '' }).success).toBe(true)
        expect(accountFormSchema.safeParse({ ...account, goal: 0 }).success).toBe(false)
        expect(accountFormSchema.safeParse({ ...account, goal: -1 }).success).toBe(false)
        expect(accountFormSchema.safeParse({ ...account, goal: '10000000000' }).success).toBe(false)
        expect(accountFormSchema.safeParse({ ...account, goal: '1.234' }).success).toBe(false)
    })

    it('creates an account with a zero balance by default', async () => {
        const onSubmit = vi.fn()
        render(<AccountForm submitLabel="Create" onSubmit={onSubmit} />)

        const user = userEvent.setup()
        await user.type(screen.getByRole('textbox', { name: 'Account name' }), 'Cash')
        await user.click(screen.getByRole('button', { name: 'Create' }))

        expect(onSubmit).toHaveBeenCalledWith(
            expect.objectContaining({ name: 'Cash', currentBalance: 0 }),
        )
    })

    it('omits an unchanged balance on metadata-only edits', async () => {
        const onSubmit = vi.fn()
        const initialValues: AccountFormValues = {
            ...validAccount,
            name: 'Checking',
            currentBalance: 1250,
        }
        render(
            <AccountForm
                initialValues={initialValues}
                submitLabel="Save changes"
                onSubmit={onSubmit}
            />,
        )

        const user = userEvent.setup()
        const name = screen.getByRole('textbox', { name: 'Account name' })
        await user.clear(name)
        await user.type(name, 'Updated checking')
        await user.click(screen.getByRole('button', { name: 'Save changes' }))

        const submitted = onSubmit.mock.calls[0]?.[0]
        expect(submitted).toMatchObject({ name: 'Updated checking' })
        expect(submitted).not.toHaveProperty('currentBalance')
    })

    it('submits an intentionally changed signed balance', async () => {
        const onSubmit = vi.fn()
        render(
            <AccountForm
                initialValues={{ ...validAccount, currentBalance: 1250 }}
                submitLabel="Save changes"
                onSubmit={onSubmit}
            />,
        )

        const user = userEvent.setup()
        const balance = screen.getByRole('textbox', { name: 'Current balance' })
        await user.clear(balance)
        await user.type(balance, '-850.75')
        await user.click(screen.getByRole('button', { name: 'Save changes' }))

        expect(onSubmit).toHaveBeenCalledWith(expect.objectContaining({ currentBalance: -850.75 }))
    })

    it('allows clearing an existing savings goal', async () => {
        const onSubmit = vi.fn()
        render(
            <AccountForm
                initialValues={{ ...validAccount, goal: 6000 }}
                submitLabel="Save changes"
                onSubmit={onSubmit}
            />,
        )

        const user = userEvent.setup()
        await user.clear(screen.getByRole('textbox', { name: 'Savings goal (optional)' }))
        await user.click(screen.getByRole('button', { name: 'Save changes' }))

        expect(onSubmit).toHaveBeenCalledWith(expect.objectContaining({ goal: null }))
    })

    it('preserves dirty form values while applying refreshed pristine values', async () => {
        const user = userEvent.setup()
        const initialValues: AccountFormValues = {
            ...validAccount,
            name: 'Checking',
            currentBalance: 1000,
        }
        const { rerender } = render(
            <AccountForm
                initialValues={initialValues}
                submitLabel="Save changes"
                onSubmit={vi.fn()}
            />,
        )

        await user.clear(screen.getByRole('textbox', { name: 'Account name' }))
        await user.type(screen.getByRole('textbox', { name: 'Account name' }), 'Unsaved name')
        rerender(
            <AccountForm
                initialValues={{ ...initialValues, currentBalance: 1250 }}
                submitLabel="Save changes"
                onSubmit={vi.fn()}
            />,
        )

        expect(screen.getByRole('textbox', { name: 'Account name' })).toHaveValue('Unsaved name')
        expect(screen.getByRole('textbox', { name: 'Current balance' })).toHaveValue(
            formatCurrency(1250),
        )
    })

    it('disables submission while the submit callback is pending', async () => {
        const user = userEvent.setup()
        let finishSubmit: (() => void) | undefined
        const onSubmit = vi.fn(
            () =>
                new Promise<void>((resolve) => {
                    finishSubmit = resolve
                }),
        )
        render(<AccountForm submitLabel="Create" onSubmit={onSubmit} />)
        await user.type(screen.getByRole('textbox', { name: 'Account name' }), 'Checking')

        const submit = screen.getByRole('button', { name: 'Create' })
        await user.click(submit)
        expect(submit).toHaveAttribute('aria-disabled', 'true')
        await user.click(submit)
        expect(onSubmit).toHaveBeenCalledTimes(1)

        await act(async () => {
            finishSubmit?.()
        })
    })

    it('announces server errors and marks required fields', () => {
        render(
            <AccountForm
                submitLabel="Create"
                errorMessage="Unable to save account."
                onSubmit={vi.fn()}
            />,
        )

        expect(screen.getByRole('textbox', { name: 'Account name' })).toBeRequired()
        expect(screen.getByRole('alert')).toHaveTextContent('Unable to save account.')
    })

    it('submits the selected semantic color and icon identifiers', async () => {
        const user = userEvent.setup()
        const onSubmit = vi.fn()
        render(<AccountForm submitLabel="Create" onSubmit={onSubmit} />)

        await user.type(screen.getByRole('textbox', { name: 'Account name' }), 'Travel')
        await user.click(screen.getByRole('radio', { name: 'Info color' }))
        await user.click(screen.getByRole('radio', { name: 'Travel' }))
        await user.click(screen.getByRole('button', { name: 'Create' }))

        expect(onSubmit).toHaveBeenCalledWith(
            expect.objectContaining({ color: 'info', icon: 'plane' }),
        )
    })
})
