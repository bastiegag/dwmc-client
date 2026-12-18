import { MemoryRouter } from 'react-router-dom'

import type { Meta, StoryObj } from '@storybook/react-vite'

import { SectionNavigation } from './SectionNavigation'

const meta = {
    title: 'Design System/Patterns/Navigation/Section Navigation',
    component: SectionNavigation,
    tags: ['autodocs'],
    parameters: {
        docs: {
            description: {
                component:
                    'Route-based section navigation rendered by AppLayout below the AppTopBar. Items use React Router NavLink matching and can preserve query parameters in their destinations.',
            },
        },
    },
} satisfies Meta<typeof SectionNavigation>

export default meta
type Story = StoryObj<typeof meta>

const transactionItems = [
    {
        name: 'Overview',
        to: { pathname: '/transactions', search: '?month=2026-06&search=coffee' },
    },
    {
        name: 'History',
        to: { pathname: '/transactions/list', search: '?month=2026-06&search=coffee' },
    },
]

const budgetItems = [
    {
        name: 'Plan',
        to: { pathname: '/budgets', search: '?month=2026-06' },
    },
    {
        name: 'Remaining',
        to: { pathname: '/budgets/remaining', search: '?month=2026-06' },
    },
]

export const Transactions: Story = {
    args: { ariaLabel: 'Transactions views', items: transactionItems },
    render: (args) => (
        <MemoryRouter initialEntries={['/transactions/list?month=2026-06&search=coffee']}>
            <SectionNavigation {...args} />
        </MemoryRouter>
    ),
}

export const BudgetPlan: Story = {
    args: { ariaLabel: 'Budget views', items: budgetItems },
    render: (args) => (
        <MemoryRouter initialEntries={['/budgets?month=2026-06']}>
            <SectionNavigation {...args} />
        </MemoryRouter>
    ),
}

export const BudgetRemaining: Story = {
    args: { ariaLabel: 'Budget views', items: budgetItems },
    render: (args) => (
        <MemoryRouter initialEntries={['/budgets/remaining?month=2026-06']}>
            <SectionNavigation {...args} />
        </MemoryRouter>
    ),
}
