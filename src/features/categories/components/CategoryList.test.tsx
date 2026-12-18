import { describe, expect, it, vi } from 'vitest'

import { createCategory } from '@/test/fixtures/domain'
import { render, screen } from '@/test/utils/render'

import { CategoryList } from './CategoryList'

describe('CategoryList', () => {
    it('renders categories with spacing instead of row separators', () => {
        render(
            <CategoryList
                categories={[
                    createCategory({ name: 'Groceries' }),
                    createCategory({ id: 'category-dining', name: 'Dining out' }),
                ]}
                sectionColor="success"
                onEditCategory={vi.fn()}
            />,
        )

        const list = screen.getByRole('list', { name: 'Categories list' })
        expect(list).toHaveClass('space-y-1')
        expect(list).not.toHaveClass('divide-y')
        expect(screen.getByText('Groceries')).toBeInTheDocument()
        expect(screen.getByText('Dining out')).toBeInTheDocument()
    })

    it('renders the empty section message', () => {
        render(<CategoryList categories={[]} sectionColor="success" onEditCategory={vi.fn()} />)

        expect(screen.getByText('No categories in this section yet.')).toBeInTheDocument()
        expect(screen.queryByRole('list', { name: 'Categories list' })).not.toBeInTheDocument()
    })
})
