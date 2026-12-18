import type { Meta, StoryObj } from '@storybook/react-vite'
import { fn } from 'storybook/test'

import type { Account } from '@/features/accounts/types/account.types'

import { AccountList } from './AccountList'

const accounts: Account[] = [
    {
        id: 'account-chequing',
        name: 'Household account',
        isSystem: true,
        currentBalance: 2450.5,
        goal: null,
        color: 'primary',
        icon: 'wallet',
        createdAt: '2026-01-01T00:00:00.000Z',
        updatedAt: '2026-01-01T00:00:00.000Z',
    },
    {
        id: 'account-savings',
        name: 'Emergency savings',
        isSystem: false,
        currentBalance: 4200,
        goal: 6000,
        color: 'success',
        icon: 'piggy-bank',
        createdAt: '2026-01-01T00:00:00.000Z',
        updatedAt: '2026-01-01T00:00:00.000Z',
    },
]

const meta = {
    title: 'Design System/Product/Accounts/Account List',
    component: AccountList,
    tags: ['autodocs'],
    args: { accounts, onEdit: fn() },
    parameters: { layout: 'padded' },
} satisfies Meta<typeof AccountList>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}
export const ClickToEdit: Story = { args: { accounts, onEdit: fn() } }
export const Mobile: Story = {
    render: (args) => (
        <div className="max-w-[360px]">
            <AccountList {...args} />
        </div>
    ),
}
export const DarkTheme: Story = {
    render: (args) => (
        <div className="dark rounded-xl bg-background p-4">
            <AccountList {...args} />
        </div>
    ),
}
