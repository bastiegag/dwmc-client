import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'

import { createAccount } from '@/test/fixtures/domain'
import { render, screen, within } from '@/test/utils/render'

import { DashboardAccountsCard } from './DashboardAccountsCard'

describe('DashboardAccountsCard', () => {
    it('shows current balances for default, negative, zero, and long-named accounts', () => {
        const longName = 'Primary household chequing account for everyday expenses'
        const accounts = [
            createAccount({
                id: 'default',
                name: 'Main account',
                isSystem: true,
                currentBalance: 1250.25,
                color: 'success',
                icon: 'wallet',
            }),
            createAccount({
                id: 'negative',
                name: longName,
                currentBalance: -25.5,
                color: 'destructive',
                icon: 'piggy-bank',
            }),
            createAccount({
                id: 'zero',
                name: 'Reserve',
                currentBalance: 0,
            }),
        ]
        render(
            <DashboardAccountsCard
                accounts={accounts}
                isLoading={false}
                isError={false}
                isFetching={false}
                onRetry={() => {}}
            />,
            { initialEntries: ['/dashboard'] },
        )

        const list = screen.getByRole('list', { name: 'Current account balances' })
        expect(within(list).getByText('Main account')).toBeInTheDocument()
        expect(within(list).getByText(longName)).toBeInTheDocument()
        expect(within(list).getByText('Reserve')).toBeInTheDocument()
        expect(within(list).getByText('Default')).toBeInTheDocument()
        expect(within(list).getByText(/-25,50/)).toHaveClass('text-destructive-border')
        expect(within(list).getByText(/0,00/)).toBeInTheDocument()
        expect(screen.getByRole('link', { name: 'View accounts' })).toHaveAttribute(
            'href',
            '/accounts',
        )
    })

    it('shows a real empty state for an empty account list', () => {
        render(
            <DashboardAccountsCard
                accounts={[]}
                isLoading={false}
                isError={false}
                isFetching={false}
                onRetry={() => {}}
            />,
            { initialEntries: ['/dashboard'] },
        )

        expect(screen.getByRole('heading', { name: 'No accounts yet' })).toBeInTheDocument()
    })

    it('offers retry after an initial account failure without showing a zero balance', async () => {
        const user = userEvent.setup()
        const onRetry = vi.fn()
        render(
            <DashboardAccountsCard
                accounts={undefined}
                isLoading={false}
                isError
                isFetching={false}
                errorMessage="Accounts unavailable"
                onRetry={onRetry}
            />,
            { initialEntries: ['/dashboard'] },
        )

        expect(screen.getByText('Accounts unavailable')).toBeInTheDocument()
        expect(screen.queryByText(/0,00/)).not.toBeInTheDocument()
        await user.click(screen.getByRole('button', { name: 'Retry account balances' }))
        expect(onRetry).toHaveBeenCalledOnce()
    })

    it('keeps cached account balances visible after a failed refresh', async () => {
        const user = userEvent.setup()
        const onRetry = vi.fn()
        render(
            <DashboardAccountsCard
                accounts={[createAccount()]}
                isLoading={false}
                isError
                isFetching={false}
                errorMessage="Account refresh failed"
                onRetry={onRetry}
            />,
            { initialEntries: ['/dashboard'] },
        )

        expect(screen.getByText('Account refresh failed')).toBeInTheDocument()
        expect(screen.getByText('Checking')).toBeInTheDocument()
        await user.click(screen.getByRole('button', { name: 'Retry account balances' }))
        expect(onRetry).toHaveBeenCalledOnce()
    })
})
