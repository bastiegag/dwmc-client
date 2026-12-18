import { useState } from 'react'

import type { Meta, StoryObj } from '@storybook/react-vite'
import { fn } from 'storybook/test'

import { FinanceIcon } from '@/components/ui'
import { RadioGroup } from '@/components/ui/forms/RadioGroup'

import { SelectionMenuOption } from './SelectionMenuOption'

const meta = {
    title: 'Design System/Form Fields/Selection Menu Option',
    component: SelectionMenuOption,
    tags: ['autodocs'],
    args: {
        value: 'checking',
        selected: true,
        onSameSelected: fn(),
        onSelect: fn(),
        children: 'Everyday spending',
    },
} satisfies Meta<typeof SelectionMenuOption>

export default meta
type Story = StoryObj<typeof meta>

export const TextOnly: Story = {
    render: (args) => (
        <RadioGroup value={args.value}>
            <SelectionMenuOption {...args} />
            <SelectionMenuOption
                value="savings"
                selected={false}
                onSameSelected={fn()}
                onSelect={fn()}
            >
                Savings
            </SelectionMenuOption>
        </RadioGroup>
    ),
}

export const WithLeadingBadge: Story = {
    render: function LeadingOption(args) {
        const [value, setValue] = useState(args.value)

        return (
            <RadioGroup value={value} onValueChange={setValue} className="w-80">
                <SelectionMenuOption
                    {...args}
                    value="checking"
                    selected={value === 'checking'}
                    leading={<FinanceIcon icon="wallet" color="primary" shape="rounded" />}
                />
                <SelectionMenuOption
                    value="savings"
                    selected={value === 'savings'}
                    onSameSelected={() => undefined}
                    onSelect={() => setValue('savings')}
                    leading={<FinanceIcon icon="piggy-bank" color="success" shape="rounded" />}
                >
                    A longer savings account name that truncates correctly
                </SelectionMenuOption>
            </RadioGroup>
        )
    },
}

export const Disabled: Story = {
    render: (args) => (
        <RadioGroup value={args.value}>
            <SelectionMenuOption {...args} disabled />
        </RadioGroup>
    ),
}
