import type { Meta, StoryObj } from '@storybook/react-vite'
import { fn } from 'storybook/test'

import type { Account } from '@/features/accounts/types/account.types'

import { SEMANTIC_COLOR_OPTIONS } from '@/shared/semantic-colors'

import { AccountCard } from './AccountCard'

const account: Account = {
    id: 'account-chequing',
    name: 'Chequing',
    isSystem: false,
    currentBalance: 2450.5,
    goal: null,
    color: 'destructive',
    icon: 'wallet',
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
}

const savings: Account = {
    ...account,
    id: 'account-savings',
    name: 'Emergency savings',
    currentBalance: 4200,
    goal: 6000,
    color: 'secondary',
    icon: 'landmark',
}

const meta = {
    title: 'Design System/Product/Accounts/Account Card',
    component: AccountCard,
    tags: ['autodocs'],
    parameters: {
        docs: {
            description: {
                component:
                    'Select the full account card to edit it. Any account with a positive goal includes a progress indicator.',
            },
        },
    },
    args: { onEdit: fn() },
} satisfies Meta<typeof AccountCard>

export default meta
type Story = StoryObj<typeof meta>

export const Chequing: Story = { args: { account } }
export const SavingsGoal: Story = { args: { account: savings } }

export const SavingsWithoutGoal: Story = {
    args: { account: { ...savings, id: 'account-savings-no-goal', goal: null } },
}

export const SavingsGoalReached: Story = {
    args: {
        account: { ...savings, id: 'account-savings-goal-reached', currentBalance: 6000 },
    },
}

export const SavingsGoalExceeded: Story = {
    args: {
        account: { ...savings, id: 'account-savings-goal-exceeded', currentBalance: 7500 },
    },
}

export const Default: Story = { args: { account } }
export const ProtectedDefaultAccount: Story = {
    args: {
        account: {
            ...account,
            id: 'account-default',
            name: 'Household account',
            isSystem: true,
        },
    },
}

export const ZeroBalance: Story = {
    args: { account: { ...account, id: 'account-zero', name: 'Zero balance', currentBalance: 0 } },
}

export const NegativeBalance: Story = {
    args: {
        account: {
            ...account,
            id: 'account-negative',
            name: 'Credit card',
            currentBalance: -1250.75,
        },
    },
}

export const LargeBalance: Story = {
    args: {
        account: { ...account, id: 'account-large', currentBalance: 123456789.99 },
    },
}

export const LongAccountName: Story = {
    args: {
        account: {
            ...account,
            id: 'account-long-name',
            name: 'Primary household chequing account for everyday expenses',
        },
    },
}

export const InvalidIconFallback: Story = {
    args: {
        account: { ...account, icon: 'unregistered-icon' as Account['icon'], color: 'success' },
    },
}

export const InvalidColorFallback: Story = {
    args: {
        account: { ...account, icon: 'wallet', color: 'unregistered-color' as Account['color'] },
    },
}

export const ClickToEdit: Story = {
    args: { account, onEdit: fn() },
}

export const DifferentAccountColors: Story = {
    args: { account },
    render: (args) => (
        <div className="grid gap-4 sm:grid-cols-2">
            {SEMANTIC_COLOR_OPTIONS.map(({ value: color }, index) => (
                <AccountCard
                    key={color}
                    {...args}
                    account={{
                        ...account,
                        id: `account-color-${color}`,
                        name: `${color} account`,
                        color,
                        icon: index === 0 ? 'wallet' : 'landmark',
                    }}
                />
            ))}
        </div>
    ),
}

export const DifferentBalances: Story = {
    args: { account },
    render: (args) => (
        <div className="grid gap-4 sm:grid-cols-2">
            {[
                { name: 'Everyday account', currentBalance: 2500 },
                { name: 'Savings goal', currentBalance: 4200, goal: 6000 },
                { name: 'Negative balance', currentBalance: -1250.75 },
                { name: 'Zero balance', currentBalance: 0 },
            ].map(({ name, currentBalance, goal }) => (
                <AccountCard
                    key={name}
                    {...args}
                    account={{
                        ...account,
                        id: `account-${name.toLowerCase().replace(/ /g, '-')}`,
                        name,
                        currentBalance,
                        goal: goal ?? null,
                    }}
                />
            ))}
        </div>
    ),
}
