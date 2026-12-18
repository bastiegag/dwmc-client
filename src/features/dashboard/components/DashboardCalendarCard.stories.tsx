import { type ComponentProps, useState } from 'react'

import type { Meta, StoryObj } from '@storybook/react-vite'

import type { TransactionOverview } from '@/features/transactions'

import { DashboardCalendarCard } from './DashboardCalendarCard'

const baseOverview: TransactionOverview = {
    month: '2026-06',
    totals: {
        incomeTotal: 650,
        expenseTotal: 300,
        transferTotal: 400,
        netTotal: 350,
        transactionCount: 5,
    },
    counts: { income: 2, expense: 2, transfer: 1 },
    dailyCashFlow: [
        {
            date: '2026-06-05',
            incomeTotal: 500,
            expenseTotal: 150,
            transferTotal: 0,
            netTotal: 350,
        },
        {
            date: '2026-06-06',
            incomeTotal: 150,
            expenseTotal: 150,
            transferTotal: 0,
            netTotal: 0,
        },
        {
            date: '2026-06-07',
            incomeTotal: 0,
            expenseTotal: 0,
            transferTotal: 400,
            netTotal: 0,
        },
    ],
    expenseBreakdown: [],
}

const meta = {
    title: 'Design System/Product/Dashboard/Calendar',
    component: DashboardCalendarCard,
    tags: ['autodocs'],
    args: {
        month: '2026-06',
        overview: baseOverview,
        isLoading: false,
        isError: false,
        isFetching: false,
        onRetry: () => {},
    },
} satisfies Meta<typeof DashboardCalendarCard>

export default meta
type Story = StoryObj<typeof meta>

const InteractiveMonthNavigationStory = (args: ComponentProps<typeof DashboardCalendarCard>) => {
    const [month, setMonth] = useState('2026-06')
    return <DashboardCalendarCard {...args} month={month} onMonthChange={setMonth} />
}

export const TypicalActivity: Story = {}

export const EmptyMonth: Story = {
    args: {
        overview: { ...baseOverview, dailyCashFlow: [] },
    },
}

export const LargeAmounts: Story = {
    args: {
        overview: {
            ...baseOverview,
            dailyCashFlow: [
                {
                    date: '2026-06-05',
                    incomeTotal: 0,
                    expenseTotal: 123456789.99,
                    transferTotal: 0,
                    netTotal: -123456789.99,
                },
            ],
        },
    },
}

export const FutureDatedActivity: Story = {
    args: {
        overview: {
            ...baseOverview,
            dailyCashFlow: [
                {
                    date: '2026-06-28',
                    incomeTotal: 500,
                    expenseTotal: 0,
                    transferTotal: 0,
                    netTotal: 500,
                },
            ],
        },
    },
}

export const Loading: Story = {
    args: { overview: undefined, isLoading: true },
}

export const Error: Story = {
    args: {
        overview: undefined,
        isError: true,
        errorMessage: 'Calendar data unavailable.',
    },
}

export const InteractiveMonthNavigation: Story = {
    render: (args) => <InteractiveMonthNavigationStory {...args} />,
}

export const DarkTheme: Story = {
    ...TypicalActivity,
    render: (args) => (
        <div className="dark max-w-sm rounded-xl bg-background p-4">
            <DashboardCalendarCard {...args} />
        </div>
    ),
}
