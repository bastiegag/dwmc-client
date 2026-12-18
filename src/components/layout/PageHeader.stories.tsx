import type { Meta, StoryObj } from '@storybook/react-vite'

import { Button } from '@/components/ui'

import { PageHeader } from './PageHeader'

const meta = {
    title: 'Design System/Layout/Page Header',
    component: PageHeader,
    tags: ['autodocs'],
    args: {
        id: 'page-heading',
        title: 'Accounts',
        description: 'Manage accounts where your money lives.',
    },
} satisfies Meta<typeof PageHeader>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}

export const WithActions: Story = {
    args: {
        actions: <Button>Add account</Button>,
    },
}

export const HiddenTitle: Story = {
    args: {
        hideTitle: true,
    },
}

export const HiddenTitleWithActions: Story = {
    args: {
        title: 'Transactions',
        description: 'Explore and manage your transactions.',
        hideTitle: true,
        actions: <Button className="hidden lg:inline-flex">Add transaction</Button>,
    },
}

export const LongTitle: Story = {
    args: {
        title: 'Accounts and recurring household financial commitments',
    },
}
