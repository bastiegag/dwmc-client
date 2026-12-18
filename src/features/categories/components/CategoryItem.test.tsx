import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'

import { createCategory } from '@/test/fixtures/domain'
import { render, screen } from '@/test/utils/render'

import { CategoryItem } from './CategoryItem'

describe('CategoryItem', () => {
    it('renders the selected icon and edits the category from its full-row button', async () => {
        const user = userEvent.setup()
        const category = createCategory({
            name: 'A very long household category name',
            icon: 'house',
        })
        const onEdit = vi.fn()

        render(<CategoryItem category={category} sectionColor="success" onEdit={onEdit} />)

        expect(screen.getByText(category.name)).toBeInTheDocument()
        expect(screen.queryByText('Default')).not.toBeInTheDocument()
        expect(screen.getByRole('button', { name: `Edit category ${category.name}` })).toBeVisible()
        expect(screen.queryByRole('menu')).not.toBeInTheDocument()
        expect(document.querySelector('svg.lucide-house[aria-hidden="true"]')).toBeInTheDocument()

        await user.click(screen.getByRole('button', { name: `Edit category ${category.name}` }))
        expect(onEdit).toHaveBeenCalledWith(category)
    })

    it('marks system categories as default and keeps them interactive by keyboard', async () => {
        const user = userEvent.setup()
        const category = createCategory({ isSystem: true, name: 'Miscellaneous' })
        const onEdit = vi.fn()

        render(<CategoryItem category={category} sectionColor="success" onEdit={onEdit} />)

        expect(screen.getByText('Default')).toBeVisible()
        const editButton = screen.getByRole('button', { name: `Edit category ${category.name}` })
        expect(editButton).toBeVisible()
        expect(editButton.querySelector('.lucide-chevron-right')).toBeInTheDocument()

        editButton.focus()
        await user.keyboard('{Enter}')
        expect(onEdit).toHaveBeenCalledWith(category)
    })
})
