import { MemoryRouter } from 'react-router-dom'

import type { Meta, StoryObj } from '@storybook/react-vite'

import { createAccount } from '@/test/fixtures/domain'

import { DashboardSavingsGoalsCard } from './DashboardSavingsGoalsCard'

const meta = {
    title: 'Design System/Product/Dashboard/Savings Goals',
    component: DashboardSavingsGoalsCard,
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
                id: 'travel',
                name: 'Travel',
                currentBalance: 1250,
                goal: 2500,
                color: 'secondary',
                icon: 'plane',
            }),
            createAccount({
                id: 'emergency',
                name: 'Emergency fund',
                currentBalance: 1000,
                goal: 1000,
                color: 'success',
                icon: 'piggy-bank',
            }),
            createAccount({
                id: 'home',
                name: 'Home down payment',
                currentBalance: 12000,
                goal: 10000,
                color: 'primary',
                icon: 'house',
            }),
        ],
        isLoading: false,
        isError: false,
    },
} satisfies Meta<typeof DashboardSavingsGoalsCard>

export default meta
type Story = StoryObj<typeof meta>

export const GoalsInProgress: Story = {}

export const NegativeBalance: Story = {
    args: {
        accounts: [
            createAccount({
                id: 'repairs',
                name: 'Home repairs',
                currentBalance: -250,
                goal: 1000,
                color: 'destructive',
            }),
        ],
    },
}

export const CompletedAndExceededGoals: Story = {
    args: {
        accounts: [
            createAccount({
                id: 'complete',
                name: 'Completed goal',
                currentBalance: 1000,
                goal: 1000,
            }),
            createAccount({
                id: 'exceeded',
                name: 'Exceeded goal',
                currentBalance: 1500,
                goal: 1000,
            }),
        ],
    },
}

export const NoGoals: Story = { args: { accounts: [createAccount({ goal: null })] } }

export const LoadingAccountData: Story = {
    args: { accounts: undefined, isLoading: true },
}
