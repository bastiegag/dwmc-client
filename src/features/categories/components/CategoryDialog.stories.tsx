import { useState } from 'react'

import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, fn, userEvent, within } from 'storybook/test'

import type { Category, SectionWithCategories } from '@/features/categories/types'

import { CategoryDialog } from './CategoryDialog'

const sections: SectionWithCategories[] = [
    {
        id: 'section-needs',
        name: 'Needs',
        color: 'secondary',
        isSystem: false,
        createdAt: '2026-01-01T00:00:00.000Z',
        updatedAt: '2026-01-01T00:00:00.000Z',
        categories: [],
    },
]

const category: Category = {
    id: 'category-groceries',
    name: 'Groceries',
    icon: 'shopping-cart',
    sectionId: 'section-needs',
    isSystem: false,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
}

const defaultSection: SectionWithCategories = {
    id: 'section-general',
    name: 'General',
    color: 'info',
    isSystem: true,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    categories: [],
}

const defaultCategory: Category = {
    ...category,
    id: 'category-default',
    name: 'Miscellaneous',
    icon: 'banknote',
    sectionId: defaultSection.id,
    isSystem: true,
}

const meta = {
    title: 'Design System/Product/Categories/Category Dialog',
    component: CategoryDialog,
    tags: ['autodocs'],
    args: {
        open: true,
        mode: 'create',
        sections,
        onOpenChange: fn(),
        onSubmit: fn(),
    },
    parameters: {
        docs: {
            description: {
                component:
                    'Responsive category form drawer: a swipeable bottom sheet on mobile and a centered dialog on desktop. Pending saves prevent dismissal.',
            },
        },
    },
} satisfies Meta<typeof CategoryDialog>

export default meta
type Story = StoryObj<typeof meta>

export const Create: Story = {
    args: {},
    parameters: { viewport: { defaultViewport: 'smallMobile' } },
}

export const Edit: Story = {
    args: {
        mode: 'edit',
        initialValues: {
            name: 'Groceries',
            icon: 'shopping-cart',
            sectionId: 'section-needs',
        },
        deleteEntity: category,
        onDelete: fn(),
    },
    parameters: { viewport: { defaultViewport: 'desktop' } },
}

export const RenamedDefaultCategory: Story = {
    args: {
        mode: 'edit',
        sections: [defaultSection],
        initialValues: {
            name: defaultCategory.name,
            icon: defaultCategory.icon,
            sectionId: defaultCategory.sectionId,
        },
        deleteEntity: defaultCategory,
    },
    parameters: { viewport: { defaultViewport: 'desktop' } },
}

export const ContextualCreate: Story = {
    args: {
        initialValues: {
            name: '',
            icon: 'shopping-cart',
            sectionId: 'section-needs',
        },
    },
    parameters: { viewport: { defaultViewport: 'desktop' } },
}

export const MobileEdit: Story = {
    args: {
        mode: 'edit',
        initialValues: {
            name: 'Groceries',
            icon: 'shopping-cart',
            sectionId: 'section-needs',
        },
    },
    parameters: { viewport: { defaultViewport: 'smallMobile' } },
}

export const Controlled: Story = {
    render: function ControlledRender() {
        const [open, setOpen] = useState(true)

        return (
            <>
                <button type="button" onClick={() => setOpen(true)}>
                    Open category dialog
                </button>
                <CategoryDialog
                    open={open}
                    mode="create"
                    sections={sections}
                    onOpenChange={setOpen}
                    onSubmit={fn()}
                />
            </>
        )
    },
}

export const Pending: Story = {
    args: { isPending: true },
    play: async () => {
        const canvas = within(document.body)
        await userEvent.keyboard('{Escape}')
        await expect(canvas.getByRole('dialog', { name: 'Create category' })).toBeVisible()
        await expect(canvas.getByRole('button', { name: 'Close category dialog' })).toBeDisabled()
    },
}

export const Deleting: Story = {
    args: {
        ...Edit.args,
        isDeletePending: true,
        onDelete: fn(),
    },
}

export const Error: Story = {
    args: { errorMessage: 'The category could not be saved. Please try again.' },
}

export const ValidationErrors: Story = {
    args: {},
    play: async () => {
        const canvas = within(document.body)
        await userEvent.click(canvas.getByRole('button', { name: 'Create category' }))
        await canvas.findAllByRole('alert')
    },
    parameters: { viewport: { defaultViewport: 'smallMobile' } },
}
