import type { Meta, StoryObj } from '@storybook/react-vite'
import { Check } from 'lucide-react'

import { FinanceIcon } from '@/components/ui'

import { SEMANTIC_COLOR_OPTIONS } from '@/shared/semantic-colors'

import { CircularProgress } from './CircularProgress'
import type { ProgressColor } from './Progress'

const meta = {
    title: 'Design System/Primitives/Feedback/Circular Progress',
    component: CircularProgress,
    tags: ['autodocs'],
    parameters: { layout: 'centered' },
    args: {
        value: 65,
        color: 'primary',
        size: 'md',
        'aria-label': 'Circular progress',
    },
    argTypes: {
        value: {
            control: { type: 'number', min: 0, max: 150, step: 1 },
        },
        color: {
            control: 'select',
            options: [
                'default',
                'primary',
                'secondary',
                'destructive',
                'warning',
                'success',
                'info',
            ],
        },
        size: {
            control: 'select',
            options: ['sm', 'md', 'lg'],
        },
    },
} satisfies Meta<typeof CircularProgress>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = { args: {} }
export const Empty: Story = { args: { value: 0, 'aria-label': 'Empty progress' } }
export const Partial: Story = { args: { value: 42, 'aria-label': 'Partial progress' } }
export const Quarter: Story = { args: { value: 25, 'aria-label': 'Quarter progress' } }
export const Half: Story = { args: { value: 50, 'aria-label': 'Half progress' } }
export const ThreeQuarter: Story = {
    args: { value: 75, 'aria-label': 'Three-quarter progress' },
}
export const Full: Story = { args: { value: 100, 'aria-label': 'Full progress' } }
export const Above100Percent: Story = {
    args: { value: 135, 'aria-label': 'Over-complete progress', 'aria-valuetext': '135% complete' },
}
export const Unavailable: Story = {
    args: { value: null, 'aria-label': 'Unavailable progress' },
}

const colors: ProgressColor[] = [
    'default',
    'primary',
    'secondary',
    'destructive',
    'warning',
    'success',
    'info',
]

export const SemanticColors: Story = {
    render: () => (
        <div className="flex flex-wrap gap-6">
            {colors.map((color) => (
                <CircularProgress
                    key={color}
                    value={65}
                    color={color}
                    aria-label={`${color} progress`}
                />
            ))}
        </div>
    ),
}

export const FinanceSectionColors: Story = {
    render: () => (
        <div className="flex flex-wrap gap-6">
            {SEMANTIC_COLOR_OPTIONS.map(({ value, label }) => (
                <CircularProgress
                    key={value}
                    value={65}
                    color={value}
                    aria-label={`${label} section progress`}
                >
                    <FinanceIcon icon="shopping-bag" color={value} />
                </CircularProgress>
            ))}
        </div>
    ),
}

export const SizeVariants: Story = {
    render: () => (
        <div className="flex items-center gap-6">
            {(['sm', 'md', 'lg'] as const).map((size) => (
                <CircularProgress
                    key={size}
                    value={65}
                    size={size}
                    aria-label={`${size} progress`}
                />
            ))}
        </div>
    ),
}

export const CompleteSizeVariants: Story = {
    render: () => (
        <div className="flex items-center gap-6">
            {(['sm', 'md', 'lg'] as const).map((size) => (
                <CircularProgress
                    key={size}
                    value={100}
                    size={size}
                    aria-label={`${size} complete progress`}
                />
            ))}
        </div>
    ),
}

export const CenteredIcon: Story = {
    args: {
        children: <FinanceIcon icon="coffee" color="warning" />,
        'aria-label': 'Coffee spending progress',
    },
}

export const CenteredPercentage: Story = {
    args: {
        children: <span className="text-sm font-semibold tabular-nums">65%</span>,
        'aria-label': 'Progress at 65 percent',
        'aria-valuetext': '65% complete',
    },
}

export const CenteredContent: Story = {
    args: {
        children: (
            <span className="grid size-9 place-items-center rounded-full bg-primary text-primary-foreground">
                <Check className="size-4" aria-hidden="true" />
            </span>
        ),
    },
}

export const WithoutCenteredContent: Story = { args: { children: undefined } }

export const LightTheme: Story = {
    decorators: [
        (Story) => (
            <div className="rounded-md bg-background p-6 text-foreground">
                <Story />
            </div>
        ),
    ],
}

export const DarkTheme: Story = {
    decorators: [
        (Story) => (
            <div className="dark rounded-md bg-background p-6 text-foreground">
                <Story />
            </div>
        ),
    ],
}
