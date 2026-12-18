import { useState } from 'react'

import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'

import { CategoryDialog, SectionDialog } from '@/features/categories/components'

import { createCategory, createSectionWithCategories } from '@/test/fixtures/domain'
import { render, screen, waitFor, within } from '@/test/utils/render'

const sections = [createSectionWithCategories()]

describe('category dialogs accessibility', () => {
    it('focuses the close control and closes on Escape', async () => {
        const user = userEvent.setup()
        const onOpenChange = vi.fn()

        render(<SectionDialog open mode="create" onOpenChange={onOpenChange} onSubmit={vi.fn()} />)

        expect(
            screen.getByRole('dialog', {
                name: 'Create section',
                description: 'Enter the section details and submit the form.',
            }),
        ).toBeInTheDocument()
        await waitFor(() =>
            expect(screen.getByRole('button', { name: /close section dialog/i })).toHaveFocus(),
        )

        await user.keyboard('{Escape}')
        expect(onOpenChange.mock.calls[0]?.[0]).toBe(false)
    })

    it('restores focus to the opener after closing', async () => {
        const user = userEvent.setup()
        const ControlledCategoryDialog = () => {
            const [open, setOpen] = useState(false)

            return (
                <>
                    <button type="button" onClick={() => setOpen(true)}>
                        Open category
                    </button>
                    <CategoryDialog
                        open={open}
                        mode="create"
                        sections={sections}
                        onOpenChange={setOpen}
                        onSubmit={vi.fn()}
                    />
                </>
            )
        }
        render(<ControlledCategoryDialog />)

        const opener = screen.getByRole('button', { name: 'Open category' })
        await user.click(opener)
        await user.click(screen.getByRole('button', { name: /close category dialog/i }))

        expect(screen.getByRole('button', { name: 'Open category' })).toHaveFocus()
    })

    it('exposes modal semantics for keyboard users', () => {
        render(
            <CategoryDialog
                open
                mode="create"
                sections={sections}
                onOpenChange={vi.fn()}
                onSubmit={vi.fn()}
            />,
        )

        const closeButton = screen.getByRole('button', { name: /close category dialog/i })
        const submitButton = screen.getByRole('button', { name: /create category/i })
        expect(
            screen.getByRole('dialog', {
                name: 'Create category',
                description: 'Enter the category details and submit the form.',
            }),
        ).toBeInTheDocument()
        submitButton.focus()
        expect(submitButton).toHaveFocus()
        closeButton.focus()
        expect(closeButton).toHaveFocus()
    })

    it('prevents a pending section dialog from being dismissed', async () => {
        const user = userEvent.setup()
        const onOpenChange = vi.fn()

        render(
            <SectionDialog
                open
                mode="create"
                isPending
                onOpenChange={onOpenChange}
                onSubmit={vi.fn()}
            />,
        )

        expect(screen.getByRole('button', { name: /close section dialog/i })).toBeDisabled()
        expect(screen.getByLabelText(/section name/i)).toBeDisabled()
        await user.keyboard('{Escape}')

        expect(onOpenChange).not.toHaveBeenCalled()
        expect(screen.getByRole('dialog', { name: 'Create section' })).toBeInTheDocument()
    })

    it('prevents a pending category dialog from being dismissed', async () => {
        const user = userEvent.setup()
        const onOpenChange = vi.fn()

        render(
            <CategoryDialog
                open
                mode="create"
                sections={sections}
                isPending
                onOpenChange={onOpenChange}
                onSubmit={vi.fn()}
            />,
        )

        expect(screen.getByRole('button', { name: /close category dialog/i })).toBeDisabled()
        await user.keyboard('{Escape}')

        expect(onOpenChange).not.toHaveBeenCalled()
        expect(screen.getByRole('dialog', { name: 'Create category' })).toBeInTheDocument()
    })

    it('keeps unsaved category values when delete confirmation is cancelled', async () => {
        const user = userEvent.setup()
        const category = createCategory()
        const onDelete = vi.fn().mockResolvedValue(undefined)

        render(
            <CategoryDialog
                open
                mode="edit"
                sections={sections}
                initialValues={{
                    name: category.name,
                    icon: category.icon,
                    sectionId: category.sectionId,
                }}
                deleteEntity={category}
                onDelete={onDelete}
                onOpenChange={vi.fn()}
                onSubmit={vi.fn()}
            />,
        )

        const nameInput = screen.getByLabelText(/category name/i)
        await user.clear(nameInput)
        await user.type(nameInput, 'Renamed locally')
        await user.click(screen.getByRole('button', { name: 'Delete category' }))

        const confirmation = await screen.findByRole('alertdialog')
        expect(confirmation).toHaveTextContent(
            'Transactions using this category will be moved to your default category.',
        )
        await user.click(within(confirmation).getByRole('button', { name: 'Cancel' }))

        expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
        expect(nameInput).toHaveValue('Renamed locally')
        expect(onDelete).not.toHaveBeenCalled()
    })

    it('keeps protected category editable without exposing delete or relocation', () => {
        const systemCategory = createCategory({ isSystem: true })

        render(
            <CategoryDialog
                open
                mode="edit"
                sections={sections}
                deleteEntity={systemCategory}
                initialValues={{
                    name: systemCategory.name,
                    icon: systemCategory.icon,
                    sectionId: systemCategory.sectionId,
                }}
                onOpenChange={vi.fn()}
                onSubmit={vi.fn()}
                onDelete={vi.fn()}
            />,
        )

        expect(screen.getByLabelText(/category name/i)).toHaveValue(systemCategory.name)
        expect(screen.getByRole('combobox', { name: 'Section' })).toBeDisabled()
        expect(screen.queryByRole('button', { name: 'Delete category' })).not.toBeInTheDocument()
        expect(
            screen.getByRole('dialog', {
                name: 'Edit category',
                description:
                    'This is your default category. It cannot be deleted or moved to another section.',
            }),
        ).toBeInTheDocument()
    })

    it('keeps a protected default section editable without exposing delete', () => {
        const systemSection = createSectionWithCategories([], {
            name: 'General',
            isSystem: true,
        })

        render(
            <SectionDialog
                open
                mode="edit"
                initialValues={{ name: systemSection.name, color: systemSection.color }}
                deleteEntity={systemSection}
                onOpenChange={vi.fn()}
                onSubmit={vi.fn()}
                onDelete={vi.fn()}
            />,
        )

        expect(screen.getByLabelText(/section name/i)).toHaveValue('General')
        expect(screen.getByRole('radio', { name: 'Success color' })).toHaveAttribute(
            'aria-checked',
            'true',
        )
        expect(screen.queryByRole('button', { name: 'Delete section' })).not.toBeInTheDocument()
        expect(
            screen.getByRole('dialog', {
                name: 'Edit section',
                description: 'This is your default section. It cannot be deleted.',
            }),
        ).toBeInTheDocument()
    })

    it('describes section deletion using the default section name', async () => {
        const user = userEvent.setup()
        const section = createSectionWithCategories([], { name: 'Food' })

        render(
            <SectionDialog
                open
                mode="edit"
                initialValues={{ name: section.name, color: section.color }}
                deleteEntity={section}
                onOpenChange={vi.fn()}
                onSubmit={vi.fn()}
                onDelete={vi.fn()}
            />,
        )

        await user.click(screen.getByRole('button', { name: 'Delete section' }))
        expect(await screen.findByRole('alertdialog')).toHaveTextContent(
            'Categories in this section will be moved to your default section.',
        )
    })
})
