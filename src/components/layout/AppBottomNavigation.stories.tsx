import { MemoryRouter } from 'react-router-dom'

import type { Meta, StoryObj } from '@storybook/react-vite'

import { AppBottomNavigation } from './AppBottomNavigation'

const BottomNavigationStory = ({ route }: { route: string }) => (
    <MemoryRouter initialEntries={[route]}>
        <div className="min-h-40 bg-background">
            <AppBottomNavigation />
        </div>
    </MemoryRouter>
)

const meta = {
    title: 'Design System/Patterns/Navigation/Mobile Bottom Navigation',
    component: AppBottomNavigation,
    tags: ['autodocs'],
    parameters: {
        layout: 'fullscreen',
        viewport: { defaultViewport: 'smallMobile' },
        docs: {
            description: {
                component:
                    'Mobile primary navigation for Dashboard, Transactions, Budgets, and Accounts. The active route is announced, while month and transaction filters are preserved in relevant destinations.',
            },
        },
    },
    render: () => <BottomNavigationStory route="/dashboard" />,
} satisfies Meta<typeof AppBottomNavigation>

export default meta
type Story = StoryObj<typeof meta>

export const Home: Story = {}

export const TransactionsHistory: Story = {
    render: () => <BottomNavigationStory route="/transactions/list?month=2026-11" />,
}

export const DarkTheme: Story = {
    decorators: [
        (StoryComponent) => (
            <div className="dark min-h-40 bg-background text-foreground">
                <StoryComponent />
            </div>
        ),
    ],
}
