import type { Meta, StoryObj } from '@storybook/react-vite'

import type { Account } from '@/features/accounts/types/account.types'

import { AccountsSummary } from './AccountsSummary'

const storyAccount = (
    id: string,
    name: string,
    currentBalance: number,
    overrides: Partial<Account> = {},
): Account => ({
    id,
    name,
    isSystem: false,
    currentBalance,
    goal: null,
    color: 'primary',
    icon: 'wallet',
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    ...overrides,
})

const positiveAccounts = [
    storyAccount('checking', 'Household account', 3500, { isSystem: true }),
    storyAccount('savings', 'Savings goal', 8000, {
        goal: 10000,
        color: 'success',
        icon: 'piggy-bank',
    }),
    storyAccount('negative', 'Negative balance', -1200, {
        color: 'warning',
        icon: 'credit-card',
    }),
    storyAccount('investment', 'Long-term account', 12500, {
        color: 'secondary',
        icon: 'landmark',
    }),
]

const meta = {
    title: 'Design System/Product/Accounts/Accounts Summary',
    component: AccountsSummary,
    tags: ['autodocs'],
    args: { accounts: positiveAccounts },
    parameters: {
        docs: {
            description: {
                component:
                    'A four-indicator account summary with native horizontal scrolling, snap points, and accessible manual navigation. It does not auto-rotate. Use the viewport and theme toolbar to inspect responsive and themed layouts.',
            },
        },
        layout: 'padded',
    },
} satisfies Meta<typeof AccountsSummary>

export default meta
type Story = StoryObj<typeof meta>

export const PositiveNetBalance: Story = {}

export const NegativeNetBalance: Story = {
    args: {
        accounts: [
            storyAccount('positive', 'Positive balance', 500),
            storyAccount('negative', 'Negative balance', -1800, {
                color: 'destructive',
                icon: 'landmark',
            }),
        ],
    },
}

export const ZeroBalance: Story = {
    args: {
        accounts: [
            storyAccount('zero-1', 'Primary account', 0),
            storyAccount('zero-2', 'Secondary account', 0),
        ],
    },
}

export const PositiveAndNegativeBalances: Story = { args: { accounts: positiveAccounts } }

export const MultipleAccountsAndGoals: Story = {
    args: {
        accounts: [
            storyAccount('everyday', 'Everyday account', 2500),
            storyAccount('trip', 'Trip fund', 7000, { goal: 10000 }),
            storyAccount('home', 'Home project', 9400, { goal: 20000 }),
            storyAccount('shortfall', 'Negative balance', -14500),
            storyAccount('cash', 'Cash reserve', 120),
        ],
    },
}

export const LightTheme: Story = {
    render: (args) => (
        <div className="light rounded-xl bg-background p-4">
            <AccountsSummary {...args} />
        </div>
    ),
}

export const DarkTheme: Story = {
    render: (args) => (
        <div className="dark rounded-xl bg-background p-4">
            <AccountsSummary {...args} />
        </div>
    ),
}

export const Mobile: Story = {
    render: (args) => (
        <div className="max-w-[360px]">
            <AccountsSummary {...args} />
        </div>
    ),
}

export const Desktop: Story = {
    render: (args) => (
        <div className="w-full max-w-4xl">
            <AccountsSummary {...args} />
        </div>
    ),
}
