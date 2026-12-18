import type { Meta, StoryObj } from '@storybook/react-vite'
import { fn } from 'storybook/test'

import { withAppProviders } from '../../../../.storybook/with-app-providers'
import { BudgetSectionDialog } from './BudgetSectionDialog'

const meta = {
    title: 'Design System/Product/Budgets/Budget Section Dialog',
    component: BudgetSectionDialog,
    tags: ['autodocs'],
    decorators: [withAppProviders],
    args: {
        open: true,
        mode: 'create',
        initialValues: { name: '', month: '2026-06' },
        onOpenChange: fn(),
        onSubmit: fn(),
    },
} satisfies Meta<typeof BudgetSectionDialog>

export default meta
type Story = StoryObj<typeof meta>

export const Create: Story = {
    parameters: { viewport: { defaultViewport: 'smallMobile' } },
}

export const Rename: Story = {
    args: {
        mode: 'edit',
        initialValues: { name: 'Household', month: '2026-06' },
    },
    parameters: { viewport: { defaultViewport: 'desktop' } },
}

export const DeleteEmptySection: Story = {
    args: {
        mode: 'edit',
        initialValues: { name: 'Household', month: '2026-06' },
        canDelete: true,
        onDelete: fn(),
    },
}

export const DuplicateNameError: Story = {
    args: {
        errorMessage: 'A budget section with this name already exists.',
    },
}
