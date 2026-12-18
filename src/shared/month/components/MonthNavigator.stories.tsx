import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, fn, userEvent, within } from 'storybook/test'

import { MonthNavigator } from './MonthNavigator'

const meta = {
    title: 'Design System/Patterns/Month Navigation/Month Navigator',
    component: MonthNavigator,
    tags: ['autodocs'],
    args: {
        label: 'November 2026',
        onPreviousMonth: fn(),
        onNextMonth: fn(),
    },
    decorators: [
        (Story) => (
            <div className="w-full max-w-[420px]">
                <Story />
            </div>
        ),
    ],
    parameters: {
        docs: {
            description: {
                component:
                    'Controlled, page-agnostic month navigation. Callers provide the label, optional subtitle, and navigation or center-action callbacks.',
            },
        },
    },
} satisfies Meta<typeof MonthNavigator>

export default meta
type Story = StoryObj<typeof meta>

export const Monthly: Story = {
    args: { label: 'November 2026' },
}

export const WithTransactionCount: Story = {
    args: { label: 'November 2026', subtitle: '23 transactions' },
}

export const WithoutSubtitle: Story = {
    args: { label: 'November 2026', subtitle: undefined },
}

export const ZeroTransactions: Story = {
    args: { label: 'November 2026', subtitle: '0 transactions' },
}

export const OneTransaction: Story = {
    args: { label: 'November 2026', subtitle: '1 transaction' },
}

export const LoadingSubtitle: Story = {
    args: {
        label: 'November 2026',
        subtitle: '23 transactions',
        isSubtitleLoading: true,
    },
}

export const DisabledPrevious: Story = {
    args: { label: 'November 2026', previousMonthDisabled: true },
}

export const DisabledNavigation: Story = {
    args: { label: 'November 2026', previousMonthDisabled: true, nextMonthDisabled: true },
}

export const InteractiveCenterAction: Story = {
    args: {
        label: 'November 2026',
        onCenterClick: fn(),
        centerActionLabel: 'Open transaction filters',
    },
    play: async ({ args, canvasElement }) => {
        const canvas = within(canvasElement)
        await userEvent.click(
            canvas.getByRole('button', {
                name: 'Open transaction filters: November 2026',
            }),
        )
        await expect(args.onCenterClick).toHaveBeenCalledOnce()
    },
}

export const OneActiveFilter: Story = {
    args: {
        label: 'November 2026',
        onCenterClick: fn(),
        centerActionLabel: 'Open transaction filters',
        centerActionIndicator: { count: 1, accessibleLabel: '1 active filter' },
    },
}

export const MultipleActiveFilters: Story = {
    args: {
        label: 'November 2026',
        onCenterClick: fn(),
        centerActionLabel: 'Open transaction filters',
        centerActionIndicator: { count: 3, accessibleLabel: '3 active filters' },
    },
}

export const LongLabel: Story = {
    args: {
        label: 'November 2026',
        subtitle: '23 transactions',
    },
}

export const MobileViewport: Story = {
    args: { label: 'November 2026', subtitle: '23 transactions' },
    render: (args) => (
        <div className="w-[320px]">
            <MonthNavigator {...args} />
        </div>
    ),
}

export const MobileWithActiveFilters: Story = {
    args: {
        label: 'December 2026',
        subtitle: '23 transactions',
        onCenterClick: fn(),
        centerActionLabel: 'Open transaction filters',
        centerActionIndicator: { count: 3, accessibleLabel: '3 active filters' },
    },
    render: (args) => (
        <div className="w-[320px]">
            <MonthNavigator {...args} />
        </div>
    ),
}

export const DarkTheme: Story = {
    args: {
        label: 'November 2026',
        subtitle: '23 transactions',
        onCenterClick: fn(),
        centerActionLabel: 'Open transaction filters',
        centerActionIndicator: { count: 2, accessibleLabel: '2 active filters' },
    },
    render: (args) => (
        <div className="dark rounded-xl bg-background p-4">
            <MonthNavigator {...args} />
        </div>
    ),
}
