import type { Meta, StoryObj } from '@storybook/react-vite'
import { fn } from 'storybook/test'

import { QueryState } from '@/components/feedback'

import type { Category, SectionWithCategories } from '@/features/categories/types'

import { ThemeProvider } from '@/shared/theme'

import { EmptyCategoriesState } from './EmptyCategoriesState'
import { SectionList } from './SectionList'

const sections: SectionWithCategories[] = [
    {
        id: 'section-needs',
        name: 'Needs',
        color: 'secondary',
        isSystem: false,
        createdAt: '2026-01-01T00:00:00.000Z',
        updatedAt: '2026-01-01T00:00:00.000Z',
        categories: [
            {
                id: 'category-groceries',
                name: 'Groceries',
                icon: 'shopping-cart',
                sectionId: 'section-needs',
                isSystem: false,
                createdAt: '2026-01-01T00:00:00.000Z',
                updatedAt: '2026-01-01T00:00:00.000Z',
            },
        ],
    },
    {
        id: 'section-wants',
        name: 'Wants',
        color: 'warning',
        isSystem: false,
        createdAt: '2026-01-01T00:00:00.000Z',
        updatedAt: '2026-01-01T00:00:00.000Z',
        categories: [
            {
                id: 'category-dining',
                name: 'Dining out',
                icon: 'utensils',
                sectionId: 'section-wants',
                isSystem: false,
                createdAt: '2026-01-01T00:00:00.000Z',
                updatedAt: '2026-01-01T00:00:00.000Z',
            },
        ],
    },
]

const meta = {
    title: 'Design System/Product/Categories/Section List',
    component: SectionList,
    tags: ['autodocs'],
    args: {
        sections,
        onEditSection: fn(),
        onAddCategory: fn(),
        onEditCategory: fn<(category: Category) => void>(),
    },
} satisfies Meta<typeof SectionList>

export default meta
type Story = StoryObj<typeof meta>

export const MultipleSections: Story = { args: {} }

export const ProtectedDefaults: Story = {
    args: {
        sections: [
            sections[0],
            {
                ...sections[1],
                isSystem: true,
                categories: sections[1].categories.map((category) => ({
                    ...category,
                    isSystem: true,
                })),
            },
        ],
    },
}

export const NoSections: Story = {
    render: () => <EmptyCategoriesState />,
}

export const Loading: Story = {
    render: () => (
        <QueryState
            isLoading
            isError={false}
            loadingLabel="Loading categories"
            errorTitle="Could not load categories"
            fallbackErrorMessage="Please refresh and try again."
        />
    ),
}

export const Error: Story = {
    render: () => (
        <QueryState
            isLoading={false}
            isError
            loadingLabel="Loading categories"
            errorTitle="Could not load categories"
            errorMessage="The category list could not be loaded."
            fallbackErrorMessage="Please refresh and try again."
            onRetry={fn()}
        />
    ),
}

export const Mobile: Story = {
    parameters: { viewport: { defaultViewport: 'smallMobile' } },
}

export const Desktop: Story = {
    parameters: { viewport: { defaultViewport: 'desktop' } },
}

export const DarkTheme: Story = {
    render: (args) => (
        <ThemeProvider defaultTheme="dark">
            <SectionList {...args} />
        </ThemeProvider>
    ),
}
