import { MemoryRouter } from 'react-router-dom'

import type { Meta, StoryObj } from '@storybook/react-vite'

import { createBudget } from '@/test/fixtures/domain'

import { DashboardBudgetCard } from './DashboardBudgetCard'

const meta = {
    title: 'Design System/Product/Dashboard/Monthly Budget',
    component: DashboardBudgetCard,
    tags: ['autodocs'],
    decorators: [
        (Story) => (
            <MemoryRouter initialEntries={['/dashboard']}>
                <Story />
            </MemoryRouter>
        ),
    ],
    args: {
        budgets: [
            createBudget({
                amount: 500,
                spent: 325,
                remaining: 175,
                progress: 65,
                isOverBudget: false,
            }),
        ],
        month: '2026-06',
        isLoading: false,
        isError: false,
        isFetching: false,
        onRetry: () => {},
    },
} satisfies Meta<typeof DashboardBudgetCard>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}

export const ZeroUsage: Story = {
    args: {
        budgets: [
            createBudget({
                amount: 400,
                spent: 0,
                remaining: 400,
                progress: 0,
                isOverBudget: false,
            }),
        ],
    },
}

export const Complete: Story = {
    args: {
        budgets: [
            createBudget({
                amount: 400,
                spent: 400,
                remaining: 0,
                progress: 100,
                isOverBudget: false,
            }),
        ],
    },
}

export const Overspending: Story = {
    args: {
        budgets: [
            createBudget({
                amount: 500,
                spent: 650,
                remaining: -150,
                progress: 130,
                isOverBudget: true,
            }),
        ],
    },
}

export const ZeroPlanned: Story = {
    args: {
        budgets: [
            createBudget({
                amount: 0,
                spent: 25,
                remaining: -25,
                progress: 100,
                isOverBudget: true,
            }),
        ],
    },
}

export const NoBudgets: Story = { args: { budgets: [] } }

export const LargeAmounts: Story = {
    args: {
        budgets: [
            createBudget({
                amount: 123456789.99,
                spent: 98765432.1,
                remaining: 24691357.89,
                progress: 80,
                isOverBudget: false,
            }),
        ],
    },
    parameters: { viewport: { defaultViewport: 'smallMobile' } },
}

export const Loading: Story = {
    args: { budgets: undefined, isLoading: true },
}

export const InitialError: Story = {
    args: {
        budgets: undefined,
        isLoading: false,
        isError: true,
        errorMessage: 'Budgets unavailable',
    },
}

export const BackgroundRefreshError: Story = {
    args: { isError: true, errorMessage: 'Showing the last saved budget data.' },
}
