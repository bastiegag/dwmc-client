import type { Meta, StoryObj } from '@storybook/react-vite'
import { fn } from 'storybook/test'

import type { Account } from '@/features/accounts/types/account.types'

import { AccountSelectionField } from './AccountSelectionField'

const accounts: Account[] = [
    {
        id: 'checking',
        name: 'Everyday household account',
        isSystem: true,
        currentBalance: 1240.5,
        goal: null,
        color: 'primary',
        icon: 'wallet',
        createdAt: '2026-01-01T00:00:00.000Z',
        updatedAt: '2026-01-01T00:00:00.000Z',
    },
    {
        id: 'savings',
        name: 'Savings',
        isSystem: false,
        currentBalance: 2300,
        goal: 5000,
        color: 'success',
        icon: 'piggy-bank',
        createdAt: '2026-01-01T00:00:00.000Z',
        updatedAt: '2026-01-01T00:00:00.000Z',
    },
    {
        id: 'secondary',
        name: 'Secondary account',
        isSystem: false,
        currentBalance: 0,
        goal: null,
        color: 'secondary',
        icon: 'wallet',
        createdAt: '2026-01-01T00:00:00.000Z',
        updatedAt: '2026-01-01T00:00:00.000Z',
    },
]

const meta = {
    title: 'Design System/Form Fields/Account Selection Field',
    component: AccountSelectionField,
    tags: ['autodocs'],
    args: {
        id: 'account',
        label: 'Account',
        accounts,
        value: 'checking',
        onValueChange: fn(),
    },
} satisfies Meta<typeof AccountSelectionField>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}

export const MobileDrawer: Story = {
    parameters: { viewport: { defaultViewport: 'smallMobile' } },
}

export const DesktopSelect: Story = {
    parameters: { viewport: { defaultViewport: 'desktop' } },
}

export const Invalid: Story = {
    args: { error: 'Choose an account.' },
    parameters: { viewport: { defaultViewport: 'smallMobile' } },
}

export const InvalidIconWithValidColor: Story = {
    args: {
        accounts: [
            {
                ...accounts[0],
                name: 'Account with fallback wallet icon',
                icon: 'invalid-icon',
                color: 'success',
            },
        ],
        value: 'checking',
    },
}

export const LongAccountName: Story = {
    args: {
        accounts: [{ ...accounts[0], name: 'Everyday spending account with a very long name' }],
    },
    parameters: { viewport: { defaultViewport: 'smallMobile' } },
}

export const Disabled: Story = {
    args: { disabled: true },
}

export const DarkTheme: Story = {
    parameters: { viewport: { defaultViewport: 'smallMobile' } },
    decorators: [
        (Story) => (
            <div className="dark min-h-screen bg-background p-4">
                <Story />
            </div>
        ),
    ],
}
