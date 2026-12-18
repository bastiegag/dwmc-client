import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'

import AccountCard from '@/features/accounts/components/AccountCard'
import type { Account } from '@/features/accounts/types/account.types'

import { getFinanceIconOption } from '@/shared/finance-icons'
import { getSemanticColorClassName } from '@/shared/semantic-colors'
import { createAccount } from '@/test/fixtures/domain'
import { render, screen } from '@/test/utils/render'

describe('AccountCard', () => {
    it('shows the current balance, a semantic rounded-square icon, and opens edit on click', async () => {
        const user = userEvent.setup()
        const onEdit = vi.fn()
        const account = createAccount({ icon: 'wallet', color: 'success' })
        const { container } = render(<AccountCard account={account} onEdit={onEdit} />)

        const trigger = screen.getByRole('button', { name: `Edit ${account.name}` })
        expect(screen.getByRole('heading', { name: account.name })).toBeInTheDocument()
        expect(screen.queryByText('Default')).not.toBeInTheDocument()
        expect(container.querySelector('.lucide-wallet')).toBeInTheDocument()
        const badge = container.querySelector('.bg-success')
        expect(badge).toHaveClass(getSemanticColorClassName(account.color) ?? '')
        expect(badge).not.toHaveClass('rounded-full')
        expect(screen.getByText(/1\s*250,75/)).toBeInTheDocument()
        expect(screen.queryByRole('button', { name: /Delete/ })).not.toBeInTheDocument()
        expect(screen.queryByText(/^Edit$/)).not.toBeInTheDocument()

        await user.click(trigger)
        expect(onEdit).toHaveBeenCalledWith(account)
    })

    it('supports Enter and Space activation without duplicate edits', async () => {
        const user = userEvent.setup()
        const onEdit = vi.fn()
        const account = createAccount()

        render(<AccountCard account={account} onEdit={onEdit} />)

        const trigger = screen.getByRole('button', { name: `Edit ${account.name}` })
        trigger.focus()
        await user.keyboard('{Enter}')
        expect(onEdit).toHaveBeenCalledTimes(1)
        await user.keyboard(' ')
        expect(onEdit).toHaveBeenCalledTimes(2)
    })

    it('shows the Default badge for renamed system accounts and keeps them editable', async () => {
        const user = userEvent.setup()
        const onEdit = vi.fn()
        const account = createAccount({
            name: 'Household account',
            isSystem: true,
        })

        render(<AccountCard account={account} onEdit={onEdit} />)

        const defaultBadge = screen.getByText('Default')
        expect(defaultBadge).toHaveClass('rounded-full', 'px-2', 'py-0', 'font-medium', 'leading-4')
        expect(defaultBadge).not.toHaveClass('uppercase', 'tracking-[0.14em]')
        await user.click(screen.getByRole('button', { name: `Edit ${account.name}` }))
        expect(onEdit).toHaveBeenCalledWith(account)
    })

    it.each([
        { name: 'partial', currentBalance: 250, value: '25', text: '25% complete' },
        { name: 'complete', currentBalance: 1000, value: '100', text: '100% complete' },
        { name: 'exceeded', currentBalance: 1250, value: '100', text: '125% complete' },
    ])('renders $name savings goal progress accurately', ({ currentBalance, value, text }) => {
        const account = createAccount({
            goal: 1000,
            currentBalance,
        })

        render(<AccountCard account={account} onEdit={vi.fn()} />)

        expect(screen.getByText('Savings goal')).toBeInTheDocument()
        expect(screen.getAllByText(/1.?000,00/).length).toBeGreaterThan(0)
        expect(
            screen.getByRole('progressbar', {
                name: `Progress toward savings goal for ${account.name}`,
            }),
        ).toHaveAttribute('aria-valuenow', value)
        expect(
            screen.getByRole('progressbar', {
                name: `Progress toward savings goal for ${account.name}`,
            }),
        ).toHaveAttribute('aria-valuetext', text)
    })

    it('shows goals on any account and omits invalid or absent goals', () => {
        const accountWithGoal = createAccount({ goal: 500 })
        const noGoal = createAccount({ id: 'no-goal', goal: null })
        const invalidGoal = createAccount({ id: 'invalid-goal', goal: 0 })

        render(
            <>
                <AccountCard account={accountWithGoal} onEdit={vi.fn()} />
                <AccountCard account={noGoal} onEdit={vi.fn()} />
                <AccountCard account={invalidGoal} onEdit={vi.fn()} />
            </>,
        )

        expect(screen.getAllByText('Savings goal')).toHaveLength(1)
    })

    it('formats negative and large balances and preserves long account names', () => {
        const account = createAccount({
            name: 'A very long account name for responsive layout validation',
            currentBalance: -1234567.89,
        })
        const zeroAccount = createAccount({ name: 'Zero balance', currentBalance: 0 })

        render(
            <>
                <AccountCard account={account} onEdit={vi.fn()} />
                <AccountCard account={zeroAccount} onEdit={vi.fn()} />
            </>,
        )

        expect(
            screen.getByRole('heading', {
                name: 'A very long account name for responsive layout validation',
            }),
        ).toBeInTheDocument()
        expect(screen.getByText(/-1\s*234\s*567,89/)).toBeInTheDocument()
        expect(screen.getByText(/0,00/)).toBeInTheDocument()
    })

    it('uses the existing icon registry for account icons', () => {
        expect(getFinanceIconOption('unknown-icon')).toBeUndefined()
    })

    it('resolves account icons and colors independently and falls back for invalid values', () => {
        const validColorWithInvalidIcon = createAccount({
            name: 'Invalid icon',
            icon: 'unknown-icon' as Account['icon'],
            color: 'success',
        })
        const validIconWithInvalidColor = createAccount({
            name: 'Invalid color',
            icon: 'wallet',
            color: 'unknown-color' as Account['color'],
        })

        const { container } = render(
            <>
                <AccountCard account={validColorWithInvalidIcon} onEdit={vi.fn()} />
                <AccountCard account={validIconWithInvalidColor} onEdit={vi.fn()} />
            </>,
        )

        expect(container.querySelector('.bg-success')).toHaveClass('rounded-xl')
        expect(container.querySelector('.bg-muted')).toHaveClass('rounded-xl')
        expect(container.querySelector('.lucide-wallet')).toBeInTheDocument()
    })

    it('uses semantic progress colors and a token-based tint for valid savings goals', () => {
        const account = createAccount({
            goal: 1000,
            currentBalance: -25,
            color: 'secondary',
        })

        render(<AccountCard account={account} onEdit={vi.fn()} />)

        const progress = screen.getByRole('progressbar', {
            name: `Progress toward savings goal for ${account.name}`,
        })
        expect(progress).toHaveAttribute('aria-valuenow', '0')
        expect(progress).toHaveAttribute('aria-valuetext', '-2.5% complete')
        expect(progress).toHaveClass('h-3')
        expect(progress).not.toHaveClass('h-1.5')
        expect(progress.querySelector('.progress-stripe')).toHaveClass('bg-secondary')
    })
})
