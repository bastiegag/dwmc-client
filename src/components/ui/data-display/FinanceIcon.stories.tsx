import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect } from 'storybook/test'

import { FINANCE_ICON_REGISTRY } from '@/shared/finance-icons'
import { SEMANTIC_COLOR_OPTIONS } from '@/shared/semantic-colors'

import { FinanceIcon } from './FinanceIcon'

const meta = {
    title: 'Design System/Primitives/Data Display/Finance Icon',
    component: FinanceIcon,
    tags: ['autodocs'],
    args: {
        icon: 'wallet',
        color: 'primary',
        shape: 'circle',
        size: 'md',
    },
    argTypes: {
        icon: {
            options: FINANCE_ICON_REGISTRY.map(({ value }) => value),
            control: 'select',
        },
        color: {
            options: SEMANTIC_COLOR_OPTIONS.map(({ value }) => value),
            control: 'select',
        },
        shape: { control: 'inline-radio' },
        size: { control: 'inline-radio' },
        fallbackIcon: { control: false },
        className: { control: false },
    },
    parameters: {
        docs: {
            description: {
                component:
                    'Displays an icon from the shared finance registry using semantic colors, circle or rounded shapes, and small or medium sizing. Unknown icon or color values fall back safely.',
            },
        },
    },
} satisfies Meta<typeof FinanceIcon>

export default meta
type Story = StoryObj<typeof meta>

export const Playground: Story = {}

export const Registry: Story = {
    render: () => (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {FINANCE_ICON_REGISTRY.map(({ value, label }) => (
                <li
                    key={value}
                    className="flex items-center gap-3 rounded-lg bg-card p-3 text-sm text-card-foreground"
                >
                    <FinanceIcon icon={value} color="primary" />
                    <span>{label}</span>
                </li>
            ))}
        </ul>
    ),
}

export const UnknownIconFallback: Story = {
    args: {
        icon: 'not-in-the-finance-registry',
        'aria-label': 'Unknown icon fallback',
    },
    play: async ({ canvas }) => {
        await expect(canvas.getByRole('img', { name: 'Unknown icon fallback' })).toBeVisible()
    },
}
