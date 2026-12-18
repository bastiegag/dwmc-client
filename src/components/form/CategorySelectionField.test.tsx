import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'

import type { SectionWithCategories } from '@/features/categories/types/section.types'

import { mockMatchMedia } from '@/test/utils/mock-match-media'
import { render, screen } from '@/test/utils/render'

import { CategorySelectionField } from './CategorySelectionField'

const sections: SectionWithCategories[] = [
    {
        id: 'food',
        name: 'Food',
        color: 'warning',
        isSystem: false,
        createdAt: '2026-01-01T00:00:00.000Z',
        updatedAt: '2026-01-01T00:00:00.000Z',
        categories: [
            {
                id: 'groceries',
                name: 'Groceries',
                icon: 'shopping-cart',
                sectionId: 'food',
                isSystem: false,
                createdAt: '2026-01-01T00:00:00.000Z',
                updatedAt: '2026-01-01T00:00:00.000Z',
            },
            {
                id: 'uncategorized',
                name: 'Uncategorized',
                icon: 'utensils',
                sectionId: 'food',
                isSystem: true,
                createdAt: '2026-01-01T00:00:00.000Z',
                updatedAt: '2026-01-01T00:00:00.000Z',
            },
        ],
    },
    {
        id: 'travel',
        name: 'Travel',
        color: 'info',
        isSystem: false,
        createdAt: '2026-01-01T00:00:00.000Z',
        updatedAt: '2026-01-01T00:00:00.000Z',
        categories: [
            {
                id: 'transit',
                name: 'Transit',
                icon: 'car',
                sectionId: 'travel',
                isSystem: false,
                createdAt: '2026-01-01T00:00:00.000Z',
                updatedAt: '2026-01-01T00:00:00.000Z',
            },
        ],
    },
]

describe('CategorySelectionField', () => {
    it('filters grouped categories', async () => {
        const restoreMatchMedia = mockMatchMedia(true)
        const user = userEvent.setup()
        const onValueChange = vi.fn()
        render(
            <CategorySelectionField
                id="category"
                label="Category"
                sections={sections}
                value="groceries"
                onValueChange={onValueChange}
            />,
        )
        const trigger = screen.getByRole('button', { name: 'Category: Groceries' })

        await user.click(trigger)
        await screen.findByRole('dialog', { name: 'Select category' })
        expect(screen.getByRole('radio', { name: 'Uncategorized' })).not.toBeDisabled()
        expect(screen.getByRole('radio', { name: 'Groceries' })).toHaveClass('border-0', 'min-h-11')
        expect(
            screen.getByRole('radio', { name: 'Groceries' }).querySelector('.lucide-shopping-cart'),
        ).toBeInTheDocument()
        expect(
            screen.getByRole('radio', { name: 'Groceries' }).querySelector('.rounded-full'),
        ).toHaveClass('bg-warning')
        await user.type(screen.getByRole('searchbox', { name: 'Search categories' }), 'Travel')
        expect(screen.getByRole('radio', { name: 'Transit' })).toBeInTheDocument()
        expect(screen.queryByRole('radio', { name: 'Groceries' })).not.toBeInTheDocument()
        await user.click(screen.getByRole('radio', { name: 'Transit' }))

        expect(onValueChange).toHaveBeenCalledWith('transit')
        expect(screen.queryByRole('dialog', { name: 'Select category' })).not.toBeInTheDocument()
        expect(trigger).toHaveFocus()
        restoreMatchMedia()
    })

    it('previews the selected category icon and section color', () => {
        const restoreMatchMedia = mockMatchMedia(true)
        render(
            <CategorySelectionField
                id="category"
                label="Category"
                sections={sections}
                value="groceries"
                onValueChange={() => undefined}
            />,
        )

        const trigger = screen.getByRole('button', { name: 'Category: Groceries' })
        expect(trigger.querySelector('.lucide-shopping-cart')).toBeInTheDocument()
        expect(trigger.querySelector('.rounded-full')).toHaveClass('bg-warning')
        restoreMatchMedia()
    })

    it('renders category icons in desktop options and the selected value', async () => {
        const restoreMatchMedia = mockMatchMedia(false)
        const user = userEvent.setup()
        const { rerender } = render(
            <CategorySelectionField
                id="category"
                label="Category"
                sections={sections}
                value="groceries"
                onValueChange={() => undefined}
            />,
        )

        const trigger = screen.getByRole('combobox', { name: 'Category' })
        expect(trigger.querySelector('.lucide-shopping-cart')).toBeInTheDocument()
        expect(trigger.querySelector('.rounded-full')).toHaveClass('bg-warning')

        await user.click(trigger)
        const transitOption = await screen.findByRole('option', { name: 'Transit' })
        expect(transitOption.querySelector('.lucide-car')).toBeInTheDocument()
        expect(transitOption.querySelector('.rounded-full')).toHaveClass('bg-info')

        rerender(
            <CategorySelectionField
                id="category"
                label="Category"
                sections={sections}
                value="transit"
                onValueChange={() => undefined}
            />,
        )
        expect(trigger.querySelector('.lucide-car')).toBeInTheDocument()
        expect(trigger.querySelector('.rounded-full')).toHaveClass('bg-info')
        restoreMatchMedia()
    })

    it('uses a wallet and neutral badge for unsupported category icon and section color', () => {
        const restoreMatchMedia = mockMatchMedia(true)
        const invalidSection = {
            ...sections[0],
            color: 'not-a-semantic-color',
            categories: [
                {
                    ...sections[0].categories[0],
                    icon: 'not-a-finance-icon',
                },
            ],
        }

        render(
            <CategorySelectionField
                id="category"
                label="Category"
                sections={[invalidSection]}
                value="groceries"
                onValueChange={() => undefined}
            />,
        )

        const trigger = screen.getByRole('button', { name: 'Category: Groceries' })
        expect(trigger.querySelector('.lucide-wallet')).toBeInTheDocument()
        expect(trigger.querySelector('.rounded-full')).toHaveClass('bg-muted')
        restoreMatchMedia()
    })
})
