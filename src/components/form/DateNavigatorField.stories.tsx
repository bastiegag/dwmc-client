import { useState } from 'react'

import type { Meta, StoryObj } from '@storybook/react-vite'
import { fn } from 'storybook/test'

import { DateNavigatorField } from './DateNavigatorField'

const selectedDate = new Date(2026, 9, 15)

const meta = {
    title: 'Design System/Form Fields/Date Navigator Field',
    component: DateNavigatorField,
    tags: ['autodocs'],
    args: {
        id: 'transaction-date',
        label: 'Date',
        date: selectedDate,
        onSelect: fn(),
    },
    parameters: {
        docs: {
            description: {
                component:
                    'Controlled date-only navigation for transaction forms. Previous and next move by one local calendar day; the center opens the existing mobile calendar drawer or desktop popover.',
            },
        },
    },
} satisfies Meta<typeof DateNavigatorField>

export default meta
type Story = StoryObj<typeof meta>

export const InteractiveMobile: Story = {
    render: function InteractiveDateNavigator() {
        const [date, setDate] = useState<Date | undefined>(selectedDate)
        return (
            <DateNavigatorField
                id="interactive-date"
                label="Date"
                date={date}
                onSelect={setDate}
                required
            />
        )
    },
    parameters: { viewport: { defaultViewport: 'smallMobile' } },
}

export const DesktopPopover: Story = {
    parameters: { viewport: { defaultViewport: 'desktop' } },
}

export const NoDateSelected: Story = {
    args: { date: undefined, label: 'Choose a date' },
}

export const DisabledAdjacentDate: Story = {
    args: {
        isDateDisabled: (date: Date) => date.getDate() === selectedDate.getDate() + 1,
    },
}

export const Invalid: Story = {
    args: { error: 'Choose a transaction date.', required: true },
}

export const DarkTheme: Story = {
    decorators: [
        (Story) => (
            <div className="dark min-h-screen bg-background p-4">
                <Story />
            </div>
        ),
    ],
}
