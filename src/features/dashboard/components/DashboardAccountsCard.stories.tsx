import { MemoryRouter } from 'react-router-dom'

import type { Meta, StoryObj } from '@storybook/react-vite'

import { createAccount } from '@/test/fixtures/domain'

import { DashboardAccountsCard } from './DashboardAccountsCard'

const meta = {
    title: 'Design System/Product/Dashboard/Accounts',
    component: DashboardAccountsCard,
    tags: ['autodocs'],
    decorators: [
        (Story) => (
            <MemoryRouter initialEntries={['/dashboard']}>
                <Story />
            </MemoryRouter>
        ),
    ],
    args: {
        accounts: [
            createAccount({
                id: 'default',
                name: 'Main account',
                isSystem: true,
                currentBalance: 4250.5,
                color: 'primary',
                icon: 'wallet',
            }),
            createAccount({
                id: 'savings',
                name: 'Everyday savings',
                currentBalance: 1250,
                color: 'success',
                icon: 'piggy-bank',
            }),
            createAccount({
                id: 'credit',
                name: 'Credit card',
                currentBalance: -215.75,
                color: 'destructive',
                icon: 'credit-card',
            }),
        ],
        isLoading: false,
        isError: false,
        isFetching: false,
        onRetry: () => {},
    },
} satisfies Meta<typeof DashboardAccountsCard>

export default meta
type Story = StoryObj<typeof meta>

export const MultipleAccounts: Story = {}

export const LongAccountNames: Story = {
    args: {
        accounts: [
            createAccount({
                name: 'Primary household chequing account for everyday expenses',
                currentBalance: 1250.5,
            }),
            createAccount({
                id: 'reserve',
                name: 'Long-term reserve for planned home maintenance',
                currentBalance: 0,
                color: 'secondary',
            }),
        ],
    },
}

export const NoAccounts: Story = { args: { accounts: [] } }

export const Loading: Story = { args: { accounts: undefined, isLoading: true } }

export const InitialError: Story = {
    args: {
        accounts: undefined,
        isLoading: false,
        isError: true,
        errorMessage: 'Accounts unavailable',
    },
}

export const BackgroundRefreshError: Story = {
    args: { isError: true, errorMessage: 'Showing the last saved account balances.' },
}
