import type { Meta, StoryObj } from '@storybook/react-vite'
import type { ComponentProps } from 'react'

import { SummaryCard } from './SummaryCard'

const meta = {
    title: 'Design System/Product/Dashboard/Summary Card',
    component: SummaryCard,
    tags: ['autodocs'],
    parameters: {
        docs: {
            description: {
                component:
                    'A centered dashboard metric display used within the monthly summary. Values are formatted as CAD currency.',
            },
        },
    },
    globals: { viewport: { value: 'smallMobile', isRotated: false } },
} satisfies Meta<typeof SummaryCard>

export default meta
type Story = StoryObj<typeof meta>

const SingleMetric = (args: ComponentProps<typeof SummaryCard>) => (
    <dl aria-label="Dashboard metric" className="rounded-lg bg-muted p-4">
        <SummaryCard {...args} />
    </dl>
)

export const Income: Story = {
    args: {
        label: 'Income',
        value: 3200,
    },
    render: (args) => <SingleMetric {...args} />,
}

export const Spending: Story = {
    args: {
        label: 'Spending',
        value: 1280,
    },
    render: (args) => <SingleMetric {...args} />,
}
