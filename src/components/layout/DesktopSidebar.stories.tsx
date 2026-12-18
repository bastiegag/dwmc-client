import { MemoryRouter } from 'react-router-dom'

import type { Meta, StoryObj } from '@storybook/react-vite'

import { DesktopSidebar } from './DesktopSidebar'

const SidebarStory = ({ route }: { route: string }) => (
    <MemoryRouter initialEntries={[route]}>
        <div className="min-h-screen bg-background pl-64">
            <DesktopSidebar />
        </div>
    </MemoryRouter>
)

const meta = {
    title: 'Design System/Patterns/Navigation/Desktop Sidebar',
    component: DesktopSidebar,
    tags: ['autodocs'],
    parameters: {
        layout: 'fullscreen',
        docs: {
            description: {
                component:
                    'Desktop primary navigation for Dashboard, Transactions, Budgets, and Accounts. The active route is indicated and month or transaction filter state is preserved where applicable.',
            },
        },
    },
    render: () => <SidebarStory route="/dashboard" />,
} satisfies Meta<typeof DesktopSidebar>

export default meta
type Story = StoryObj<typeof meta>

export const Dashboard: Story = {}

export const TransactionsHistory: Story = {
    render: () => <SidebarStory route="/transactions/list?month=2026-11&search=coffee" />,
}

export const DarkTheme: Story = {
    decorators: [
        (StoryComponent) => (
            <div className="dark min-h-screen bg-background text-foreground">
                <StoryComponent />
            </div>
        ),
    ],
}
