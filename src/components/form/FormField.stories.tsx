import type { Meta, StoryObj } from '@storybook/react-vite'

import {
    Input,
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui'

import { FormField, type FormFieldProps } from './FormField'

const meta = {
    title: 'Design System/Patterns/Forms/FormField',
    component: FormField,
    tags: ['autodocs'],
    parameters: {
        docs: {
            description: {
                component:
                    'Use FormField to connect a visible label, optional description, validation error, and field state to the actual focusable control through its typed render prop.',
            },
        },
    },
} satisfies Meta<typeof FormField>

export default meta
type Story = StoryObj<Omit<FormFieldProps, 'children'>>

export const Default: Story = {
    args: { id: 'form-field-default', label: 'Display name' },
    render: () => (
        <FormField id="form-field-default" label="Display name" className="w-72">
            {(controlProps) => <Input {...controlProps} placeholder="Enter a display name" />}
        </FormField>
    ),
}

export const WithDescription: Story = {
    args: { id: 'form-field-description', label: 'Email' },
    render: () => (
        <FormField
            id="form-field-description"
            label="Email"
            description="Used only for account notifications."
            className="w-72"
        >
            {(controlProps) => <Input {...controlProps} type="email" />}
        </FormField>
    ),
}

export const Required: Story = {
    args: { id: 'form-field-required', label: 'Account name' },
    render: () => (
        <FormField id="form-field-required" label="Account name" required className="w-72">
            {(controlProps) => <Input {...controlProps} />}
        </FormField>
    ),
}

export const Invalid: Story = {
    args: { id: 'form-field-invalid', label: 'Amount' },
    render: () => (
        <FormField
            id="form-field-invalid"
            label="Amount"
            error="Enter an amount with at most two decimal places."
            className="w-72"
        >
            {(controlProps) => <Input {...controlProps} defaultValue="12.345" />}
        </FormField>
    ),
}

export const Disabled: Story = {
    args: { id: 'form-field-disabled', label: 'Archived account' },
    render: () => (
        <FormField id="form-field-disabled" label="Archived account" disabled className="w-72">
            {(controlProps) => <Input {...controlProps} defaultValue="Everyday spending" />}
        </FormField>
    ),
}

export const ExternalDescriptions: Story = {
    args: { id: 'form-field-external', label: 'Account' },
    render: () => (
        <div className="w-72 space-y-2">
            <p id="form-field-external-help" className="text-sm text-muted-foreground">
                Choose an account that belongs to this household.
            </p>
            <FormField
                id="form-field-external"
                label="Account"
                description="This account will be used for new transactions."
                aria-describedby="form-field-external-help form-field-external-help"
            >
                {(controlProps) => <Input {...controlProps} />}
            </FormField>
        </div>
    ),
}

export const CustomControl: Story = {
    args: { id: 'form-field-custom', label: 'Account' },
    render: () => (
        <FormField
            id="form-field-custom"
            label="Account"
            description="Choose the account for this transaction."
            required
            className="w-72"
        >
            {(controlProps) => (
                <Select required={controlProps.required} disabled={controlProps.disabled}>
                    <SelectTrigger
                        id={controlProps.id}
                        aria-label={controlProps['aria-label']}
                        aria-labelledby={controlProps['aria-labelledby']}
                        aria-describedby={controlProps['aria-describedby']}
                        aria-invalid={controlProps['aria-invalid']}
                        aria-required={controlProps['aria-required']}
                    >
                        <SelectValue placeholder="Choose an account" />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem value="checking">Checking</SelectItem>
                        <SelectItem value="savings">Savings</SelectItem>
                    </SelectContent>
                </Select>
            )}
        </FormField>
    ),
}
