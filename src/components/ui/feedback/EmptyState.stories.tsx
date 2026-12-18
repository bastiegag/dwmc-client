import type { Meta, StoryObj } from '@storybook/react-vite'
import { Inbox } from 'lucide-react'
import { fn } from 'storybook/test'

import { Button } from '../actions/Button'
import { EmptyState } from './EmptyState'

const meta = {
    title: 'Design System/Primitives/Feedback/Empty State',
    component: EmptyState,
    tags: ['autodocs'],
} satisfies Meta<typeof EmptyState>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
    args: {
        icon: Inbox,
        title: 'No transactions yet',
        description: 'Add your first transaction to start tracking everyday spending.',
    },
}

export const WithAction: Story = {
    args: {
        icon: Inbox,
        title: 'No transactions yet',
        description: 'Add your first transaction to start tracking everyday spending.',
        action: <Button onClick={fn()}>Add transaction</Button>,
    },
}
