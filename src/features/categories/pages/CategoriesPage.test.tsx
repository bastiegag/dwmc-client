import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { CategoriesPage } from '@/features/categories/pages/CategoriesPage'
import type { SectionWithCategories } from '@/features/categories/types'

import { createCategory, createSectionWithCategories } from '@/test/fixtures/domain'
import { render, screen, waitFor, within } from '@/test/utils/render'

const createSectionMock = vi.fn().mockResolvedValue(undefined)
const updateSectionMock = vi.fn().mockResolvedValue(undefined)
const deleteSectionMock = vi.fn().mockResolvedValue(undefined)
const createCategoryMock = vi.fn().mockResolvedValue(undefined)
const updateCategoryMock = vi.fn().mockResolvedValue(undefined)
const deleteCategoryMock = vi.fn().mockResolvedValue(undefined)

let sectionsData: SectionWithCategories[] | undefined = []
let isLoading = false
let isError = false
let isFetching = false
let error: Error | null = null
const refetchMock = vi.fn().mockResolvedValue(undefined)

vi.mock('@/features/categories/hooks', () => ({
    useSections: () => ({
        data: sectionsData,
        isLoading,
        isError,
        isFetching,
        error,
        refetch: refetchMock,
    }),
    useCreateSection: () => ({ mutateAsync: createSectionMock, isPending: false }),
    useUpdateSection: () => ({ mutateAsync: updateSectionMock, isPending: false }),
    useDeleteSection: () => ({ mutateAsync: deleteSectionMock, isPending: false }),
    useCreateCategory: () => ({ mutateAsync: createCategoryMock, isPending: false }),
    useUpdateCategory: () => ({ mutateAsync: updateCategoryMock, isPending: false }),
    useDeleteCategory: () => ({ mutateAsync: deleteCategoryMock, isPending: false }),
}))

describe('CategoriesPage', () => {
    beforeEach(() => {
        sectionsData = []
        isLoading = false
        isError = false
        isFetching = false
        error = null
        refetchMock.mockReset().mockResolvedValue(undefined)
    })

    it('shows loading state while sections are being fetched', async () => {
        sectionsData = undefined
        isLoading = true

        render(<CategoriesPage />)

        expect(screen.getByRole('status')).toHaveTextContent(/loading categories/i)
    })

    it('shows empty state when no sections exist', async () => {
        render(<CategoriesPage />)

        expect(await screen.findByText(/no categories yet/i)).toBeInTheDocument()
    })

    it('shows an error state when loading sections fails', async () => {
        sectionsData = undefined
        isError = true
        error = new Error('Categories unavailable')

        render(<CategoriesPage />)

        expect(await screen.findByText('Categories unavailable')).toBeInTheDocument()
        await userEvent.setup().click(screen.getByRole('button', { name: 'Retry' }))
        expect(refetchMock).toHaveBeenCalledTimes(1)
    })

    it('preserves cached sections and retries a failed background refresh', async () => {
        const user = userEvent.setup()
        sectionsData = [createSectionWithCategories()]
        isError = true
        error = new Error('Refresh failed')

        render(<CategoriesPage />)

        expect(screen.getByText('Food')).toBeInTheDocument()
        expect(screen.getByText('Groceries')).toBeInTheDocument()
        expect(screen.getByRole('status')).toHaveTextContent('Category list refresh failed')
        expect(screen.queryByRole('alert')).not.toBeInTheDocument()

        await user.click(screen.getByRole('button', { name: 'Retry' }))
        expect(refetchMock).toHaveBeenCalledTimes(1)
    })

    it('disables the background retry while sections are refetching', () => {
        sectionsData = [createSectionWithCategories()]
        isError = true
        isFetching = true

        render(<CategoriesPage />)

        expect(screen.getByRole('button', { name: 'Retry' })).toBeDisabled()
    })

    it('renders sections and categories from API response', async () => {
        sectionsData = [createSectionWithCategories()]

        render(<CategoriesPage />)

        expect(await screen.findByText('Food')).toBeInTheDocument()
        expect(screen.getByText('Groceries')).toBeInTheDocument()
    })

    it('creates a section when the category list is empty', async () => {
        const user = userEvent.setup()
        render(<CategoriesPage />)

        await user.click(screen.getByRole('button', { name: 'Add section' }))
        await user.type(screen.getByLabelText(/section name/i), 'Household')
        await user.click(screen.getByRole('button', { name: 'Create section' }))

        await waitFor(() =>
            expect(createSectionMock).toHaveBeenCalledWith(
                expect.objectContaining({ name: 'Household' }),
            ),
        )
    })

    it('creates a category from its section action with that section preselected', async () => {
        const user = userEvent.setup()
        sectionsData = [createSectionWithCategories()]
        render(<CategoriesPage />)

        await user.click(screen.getByRole('button', { name: 'Add category to Food' }))
        expect(screen.getByRole('combobox', { name: 'Section' })).toHaveTextContent('Food')
        await user.type(screen.getByLabelText(/category name/i), 'Utilities')
        await user.click(screen.getByRole('radio', { name: 'Phone' }))
        await user.click(screen.getByRole('button', { name: 'Create category' }))

        await waitFor(() =>
            expect(createCategoryMock).toHaveBeenCalledWith({
                name: 'Utilities',
                icon: 'smartphone',
                sectionId: 'section-1',
            }),
        )
    })

    it('shows contextual creation for regular and protected sections', async () => {
        const user = userEvent.setup()
        const otherSection = createSectionWithCategories([], {
            id: 'section-other',
            name: 'Other',
            isSystem: true,
        })
        sectionsData = [createSectionWithCategories([], { name: 'Food' }), otherSection]

        render(<CategoriesPage />)

        expect(screen.getByRole('button', { name: 'Add category to Food' })).toBeInTheDocument()
        expect(screen.getByRole('button', { name: 'Add category to Other' })).toBeInTheDocument()

        await user.click(screen.getByRole('button', { name: 'Add category to Food' }))
        expect(screen.getByRole('combobox', { name: 'Section' })).toHaveTextContent('Food')
        await user.click(screen.getByRole('button', { name: 'Close category dialog' }))
        await user.click(screen.getByRole('button', { name: 'Add category to Other' }))
        expect(screen.getByRole('combobox', { name: 'Section' })).toHaveTextContent('Other')
    })

    it('allows editing protected defaults while preserving their IDs and section association', async () => {
        const user = userEvent.setup()
        const defaultCategory = createCategory({
            id: 'default-category',
            name: 'Uncategorized',
            icon: 'coins',
            sectionId: 'section-default',
            isSystem: true,
        })
        const defaultSection = createSectionWithCategories([defaultCategory], {
            id: 'section-default',
            name: 'Other',
            color: 'secondary',
            isSystem: true,
        })
        sectionsData = [defaultSection]

        render(<CategoriesPage />)

        expect(screen.getAllByText('Default')).toHaveLength(2)

        await user.click(screen.getByRole('button', { name: 'Edit section Other' }))
        expect(screen.getByLabelText(/section name/i)).toHaveValue('Other')
        expect(screen.getByRole('radio', { name: 'Secondary color' })).toHaveAttribute(
            'aria-checked',
            'true',
        )
        expect(screen.queryByRole('button', { name: 'Delete section' })).not.toBeInTheDocument()
        await user.clear(screen.getByLabelText(/section name/i))
        await user.type(screen.getByLabelText(/section name/i), 'General')
        await user.click(screen.getByRole('radio', { name: 'Info color' }))
        await user.click(screen.getByRole('button', { name: 'Save changes' }))

        await waitFor(() =>
            expect(updateSectionMock).toHaveBeenCalledWith({
                id: 'section-default',
                input: { name: 'General', color: 'info' },
            }),
        )

        await user.click(screen.getByRole('button', { name: 'Edit category Uncategorized' }))
        expect(
            screen.getByRole('dialog', {
                name: 'Edit category',
                description:
                    'This is your default category. It cannot be deleted or moved to another section.',
            }),
        ).toBeInTheDocument()
        expect(screen.getByLabelText(/category name/i)).toHaveValue('Uncategorized')
        expect(screen.getByRole('combobox', { name: 'Section' })).toHaveTextContent('Other')
        expect(screen.getByRole('combobox', { name: 'Section' })).toBeDisabled()
        expect(screen.queryByRole('button', { name: 'Delete category' })).not.toBeInTheDocument()

        await user.clear(screen.getByLabelText(/category name/i))
        await user.type(screen.getByLabelText(/category name/i), 'Miscellaneous')
        await user.click(screen.getByRole('radio', { name: 'Banknote' }))
        await user.click(screen.getByRole('button', { name: 'Save changes' }))

        await waitFor(() =>
            expect(updateCategoryMock).toHaveBeenCalledWith({
                id: 'default-category',
                input: {
                    name: 'Miscellaneous',
                    icon: 'banknote',
                    sectionId: 'section-default',
                },
            }),
        )
    })

    it('resets the contextual section when creation moves between sections', async () => {
        const user = userEvent.setup()
        sectionsData = [
            createSectionWithCategories([], { id: 'section-food', name: 'Food' }),
            createSectionWithCategories([], { id: 'section-home', name: 'Home' }),
        ]

        render(<CategoriesPage />)

        await user.click(screen.getByRole('button', { name: 'Add category to Food' }))
        expect(screen.getByRole('combobox', { name: 'Section' })).toHaveTextContent('Food')
        await user.click(screen.getByRole('button', { name: 'Close category dialog' }))

        await user.click(screen.getByRole('button', { name: 'Add category to Home' }))
        expect(screen.getByRole('combobox', { name: 'Section' })).toHaveTextContent('Home')
    })

    it('keeps section creation available after sections exist', async () => {
        const user = userEvent.setup()
        sectionsData = [createSectionWithCategories()]
        render(<CategoriesPage />)

        await user.click(screen.getByRole('button', { name: 'Add section' }))
        expect(screen.getByRole('dialog', { name: 'Create section' })).toBeVisible()
    })

    it('shows an error when deleting a category fails', async () => {
        const user = userEvent.setup()
        deleteCategoryMock.mockRejectedValueOnce(new Error('Category delete failed'))
        sectionsData = [createSectionWithCategories()]
        render(<CategoriesPage />)

        await user.click(screen.getByRole('button', { name: 'Edit category Groceries' }))
        await user.click(screen.getByRole('button', { name: 'Delete category' }))
        const dialog = await screen.findByRole('alertdialog')
        await user.click(within(dialog).getByRole('button', { name: /Delete/i }))

        expect(await within(dialog).findByRole('alert')).toHaveTextContent('Category delete failed')
        expect(screen.getByRole('alertdialog')).toBeInTheDocument()
    })
})
