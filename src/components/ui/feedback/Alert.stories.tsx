import type { Meta, StoryObj } from '@storybook/react-vite'
import { fn } from 'storybook/test'

import { Stack } from '../layout/Stack'
import { Alert } from './Alert'

const meta = {
    title: 'Design System/Primitives/Feedback/Alert',
    component: Alert,
    tags: ['autodocs'],
    argTypes: {
        variant: {
            control: 'select',
            options: ['info', 'success', 'warning', 'destructive'],
        },
    },
} satisfies Meta<typeof Alert>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
    args: { variant: 'default' },
    render: (args) => (
        <Alert
            {...args}
            title="Monthly budget updated"
            description="Your Everyday spending budget is ready to review."
        />
    ),
}

export const Destructive: Story = {
    args: { variant: 'destructive' },
    render: (args) => (
        <Alert
            {...args}
            title="Could not save changes"
            description="Check your connection and try again."
        />
    ),
}

export const Warning: Story = {
    args: { variant: 'warning' },
    render: (args) => (
        <Alert
            {...args}
            title="Budget nearly reached"
            description="You have used 85% of this month's budget."
        />
    ),
}

export const Success: Story = {
    args: { variant: 'success' },
    render: (args) => (
        <Alert
            {...args}
            title="Transaction saved"
            description="The grocery transaction was added successfully."
        />
    ),
}

export const Info: Story = {
    args: { variant: 'info' },
    render: (args) => (
        <Alert
            {...args}
            title="New month available"
            description="Review your recurring categories before adding entries."
        />
    ),
}

export const WithAction: Story = {
    args: {
        variant: 'warning',
        title: 'Budget nearly reached',
        description: 'Review your spending before the end of the month.',
        action: { label: 'Review budget', onClick: fn() },
    },
}

export const WithSecondaryAction: Story = {
    args: {
        variant: 'info',
        title: 'New month available',
        description: 'Review your recurring categories before adding entries.',
        secondaryAction: { label: 'Later', onClick: fn() },
        action: { label: 'Review now', onClick: fn() },
    },
}

export const DisabledActions: Story = {
    args: {
        variant: 'warning',
        title: 'Budget nearly reached',
        description: 'Actions are unavailable while this alert is being handled.',
        action: { label: 'Review budget', onClick: fn(), disabled: true },
        secondaryAction: { label: 'Dismiss', onClick: fn(), disabled: true },
    },
}

export const AdjacentAlerts: Story = {
    args: { variant: 'warning' },
    render: () => (
        <Stack gap={3}>
            <Alert
                variant="warning"
                title="Budget list refresh failed"
                description="Please try again in a moment."
            />
            <Alert
                variant="warning"
                title="Could not load budget sections"
                description="Existing budgets remain available."
            />
        </Stack>
    ),
}
