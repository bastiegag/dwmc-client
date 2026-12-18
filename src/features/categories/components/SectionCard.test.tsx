import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'

import { createCategory, createSectionWithCategories } from '@/test/fixtures/domain'
import { render, screen } from '@/test/utils/render'

import { SectionCard } from './SectionCard'

describe('SectionCard', () => {
    it('renders the section and categories and edits from the section name button', async () => {
        const user = userEvent.setup()
        const section = createSectionWithCategories(
            [
                createCategory({ name: 'Groceries' }),
                createCategory({ id: 'cat-2', name: 'Dining out' }),
            ],
            { name: 'Food and household essentials' },
        )
        const onEditSection = vi.fn()
        const onAddCategory = vi.fn()

        render(
            <SectionCard
                section={section}
                onEditSection={onEditSection}
                onAddCategory={onAddCategory}
                onEditCategory={vi.fn()}
            />,
        )

        expect(
            screen.getByRole('heading', { name: 'Food and household essentials' }),
        ).toBeInTheDocument()
        expect(screen.getByText('Groceries')).toBeInTheDocument()
        expect(screen.getByText('Dining out')).toBeInTheDocument()
        expect(screen.queryByText('Default')).not.toBeInTheDocument()

        const editButton = screen.getByRole('button', {
            name: 'Edit section Food and household essentials',
        })
        expect(editButton).toHaveClass('min-h-11', 'min-w-0', 'whitespace-normal')
        expect(editButton).toHaveClass('focus-visible:ring-2')
        expect(editButton).not.toHaveClass(
            'hover:bg-(--button-tint)',
            'active:bg-(--button-tint-active)',
        )
        expect(editButton.querySelector('.lucide-pencil')).toBeInTheDocument()
        await user.click(editButton)
        expect(onEditSection).toHaveBeenCalledWith(section)
        await user.click(
            screen.getByRole('button', { name: 'Add category to Food and household essentials' }),
        )
        expect(onAddCategory).toHaveBeenCalledWith(section.id)
    })

    it('marks system records as default, keeps them editable, and allows category creation', async () => {
        const user = userEvent.setup()
        const category = createCategory({ isSystem: true, name: 'Miscellaneous' })
        const section = createSectionWithCategories([category], {
            isSystem: true,
            name: 'General',
        })
        const onEditSection = vi.fn()
        const onAddCategory = vi.fn()
        const onEditCategory = vi.fn()

        render(
            <SectionCard
                section={section}
                onEditSection={onEditSection}
                onAddCategory={onAddCategory}
                onEditCategory={onEditCategory}
            />,
        )

        expect(screen.getAllByText('Default')).toHaveLength(2)
        const editSectionButton = screen.getByRole('button', { name: 'Edit section General' })
        const editCategoryButton = screen.getByRole('button', {
            name: 'Edit category Miscellaneous',
        })
        await user.click(editSectionButton)
        await user.click(editCategoryButton)
        await user.click(screen.getByRole('button', { name: 'Add category to General' }))
        expect(onAddCategory).toHaveBeenCalledWith(section.id)
        expect(onEditSection).toHaveBeenCalledWith(section)
        expect(onEditCategory).toHaveBeenCalledWith(category)
        expect(screen.queryByRole('menu')).not.toBeInTheDocument()
    })

    it('supports keyboard activation for the section edit action', async () => {
        const user = userEvent.setup()
        const section = createSectionWithCategories([], { name: 'General' })
        const onEditSection = vi.fn()

        render(
            <SectionCard
                section={section}
                onEditSection={onEditSection}
                onAddCategory={vi.fn()}
                onEditCategory={vi.fn()}
            />,
        )

        const editButton = screen.getByRole('button', { name: 'Edit section General' })
        editButton.focus()
        await user.keyboard('{Enter}')
        await user.keyboard(' ')

        expect(onEditSection).toHaveBeenCalledTimes(2)
        expect(editButton.querySelector('.lucide-pencil')).toBeInTheDocument()
    })
})
