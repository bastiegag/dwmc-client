import { MemoryRouter } from 'react-router-dom'

import type { Meta, StoryObj } from '@storybook/react-vite'

import { AppLink } from './AppLink'

const meta = {
    title: 'Design System/Primitives/Navigation/App Link',
    component: AppLink,
    tags: ['autodocs'],
    decorators: [
        (Story) => (
            <MemoryRouter initialEntries={['/dashboard']}>
                <Story />
            </MemoryRouter>
        ),
    ],
} satisfies Meta<typeof AppLink>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
    args: {
        to: '/budgets',
        children: 'View monthly budgets',
    },
}
