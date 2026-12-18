import { useState } from 'react'

import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, fn, userEvent, within } from 'storybook/test'

import { createSectionWithCategories } from '@/test/fixtures/domain'

import { SectionDialog } from './SectionDialog'

const section = createSectionWithCategories([], { name: 'Needs', color: 'secondary' })
const defaultSection = createSectionWithCategories([], {
    id: 'section-general',
    name: 'General',
    color: 'info',
    isSystem: true,
})

const meta = {
    title: 'Design System/Product/Categories/Section Dialog',
    component: SectionDialog,
    tags: ['autodocs'],
    args: {
        open: true,
        mode: 'create',
        onOpenChange: fn(),
        onSubmit: fn(),
    },
    parameters: {
        docs: {
            description: {
                component:
                    'Responsive section form drawer: a swipeable bottom sheet on mobile and a centered dialog on desktop. Pending saves prevent dismissal.',
            },
        },
    },
} satisfies Meta<typeof SectionDialog>

export default meta
type Story = StoryObj<typeof meta>

export const Create: Story = {
    args: {},
    parameters: { viewport: { defaultViewport: 'smallMobile' } },
}

export const Edit: Story = {
    args: {
        mode: 'edit',
        initialValues: { name: 'Needs', color: 'secondary' },
        deleteEntity: section,
        onDelete: fn(),
    },
    parameters: { viewport: { defaultViewport: 'desktop' } },
}

export const RenamedDefaultSection: Story = {
    args: {
        mode: 'edit',
        initialValues: { name: defaultSection.name, color: defaultSection.color },
        deleteEntity: defaultSection,
    },
    parameters: { viewport: { defaultViewport: 'desktop' } },
}

export const MobileEdit: Story = {
    args: { mode: 'edit', initialValues: { name: 'Needs', color: 'secondary' } },
    parameters: { viewport: { defaultViewport: 'smallMobile' } },
}

export const Controlled: Story = {
    render: function ControlledRender() {
        const [open, setOpen] = useState(true)

        return (
            <>
                <button type="button" onClick={() => setOpen(true)}>
                    Open section dialog
                </button>
                <SectionDialog open={open} mode="create" onOpenChange={setOpen} onSubmit={fn()} />
            </>
        )
    },
}

export const Pending: Story = {
    args: { isPending: true },
    play: async () => {
        const canvas = within(document.body)
        await userEvent.keyboard('{Escape}')
        await expect(canvas.getByRole('dialog', { name: 'Create section' })).toBeVisible()
        await expect(canvas.getByRole('button', { name: 'Close section dialog' })).toBeDisabled()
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
    args: { errorMessage: 'The section could not be saved. Please try again.' },
}

export const ValidationErrors: Story = {
    args: {},
    play: async () => {
        const canvas = within(document.body)
        await userEvent.click(canvas.getByRole('button', { name: 'Create section' }))
        await canvas.findAllByRole('alert')
    },
    parameters: { viewport: { defaultViewport: 'smallMobile' } },
}
