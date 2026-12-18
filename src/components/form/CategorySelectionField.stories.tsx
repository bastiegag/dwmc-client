import type { Meta, StoryObj } from '@storybook/react-vite'
import { fn } from 'storybook/test'

import type { SectionWithCategories } from '@/features/categories/types/section.types'

import { CategorySelectionField } from './CategorySelectionField'

const sections: SectionWithCategories[] = [
    {
        id: 'everyday',
        name: 'Everyday',
        color: 'primary',
        isSystem: false,
        createdAt: '2026-01-01T00:00:00.000Z',
        updatedAt: '2026-01-01T00:00:00.000Z',
        categories: [
            {
                id: 'groceries',
                name: 'Groceries',
                icon: 'shopping-cart',
                sectionId: 'everyday',
                isSystem: false,
                createdAt: '2026-01-01T00:00:00.000Z',
                updatedAt: '2026-01-01T00:00:00.000Z',
            },
            {
                id: 'dining',
                name: 'Dining',
                icon: 'utensils',
                sectionId: 'everyday',
                isSystem: false,
                createdAt: '2026-01-01T00:00:00.000Z',
                updatedAt: '2026-01-01T00:00:00.000Z',
            },
        ],
    },
    {
        id: 'other',
        name: 'Other',
        color: 'secondary',
        isSystem: true,
        createdAt: '2026-01-01T00:00:00.000Z',
        updatedAt: '2026-01-01T00:00:00.000Z',
        categories: [
            {
                id: 'uncategorized',
                name: 'Uncategorized',
                icon: 'coins',
                sectionId: 'other',
                isSystem: true,
                createdAt: '2026-01-01T00:00:00.000Z',
                updatedAt: '2026-01-01T00:00:00.000Z',
            },
        ],
    },
]

const meta = {
    title: 'Design System/Form Fields/Category Selection Field',
    component: CategorySelectionField,
    tags: ['autodocs'],
    args: {
        id: 'category',
        label: 'Category',
        sections,
        value: 'groceries',
        onValueChange: fn(),
    },
} satisfies Meta<typeof CategorySelectionField>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}

export const MobileDrawer: Story = {
    parameters: { viewport: { defaultViewport: 'smallMobile' } },
}

export const DesktopSelect: Story = {
    parameters: { viewport: { defaultViewport: 'desktop' } },
}

export const Invalid: Story = {
    args: { error: 'Choose a category.' },
    parameters: { viewport: { defaultViewport: 'smallMobile' } },
}

export const InvalidIconAndColor: Story = {
    args: {
        sections: [
            {
                ...sections[0],
                color: 'not-a-semantic-color',
                categories: [
                    {
                        ...sections[0].categories[0],
                        name: 'A category with an unsupported icon and color',
                        icon: 'not-a-finance-icon',
                    },
                ],
            },
        ],
        value: 'groceries',
    },
}

export const LongCategoryName: Story = {
    args: {
        sections: [
            {
                ...sections[0],
                categories: [
                    {
                        ...sections[0].categories[0],
                        name: 'A long category name that should truncate in the menu',
                    },
                ],
            },
        ],
    },
    parameters: { viewport: { defaultViewport: 'smallMobile' } },
}

export const DarkTheme: Story = {
    parameters: { viewport: { defaultViewport: 'smallMobile' } },
    decorators: [
        (Story) => (
            <div className="dark min-h-screen bg-background p-4">
                <Story />
            </div>
        ),
    ],
}

export const SearchableGroupedOptions: Story = {
    parameters: { viewport: { defaultViewport: 'smallMobile' } },
}
