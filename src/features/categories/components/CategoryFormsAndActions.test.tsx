import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { CategoryForm, SectionForm } from '@/features/categories/components'
import type { SectionWithCategories } from '@/features/categories/types'

import { createCategory, createSectionWithCategories } from '@/test/fixtures/domain'
import { render, screen, waitFor } from '@/test/utils/render'

const createSectionMock = vi.fn().mockResolvedValue(undefined)
const updateSectionMock = vi.fn().mockResolvedValue(undefined)
const deleteSectionMock = vi.fn().mockResolvedValue(undefined)
const createCategoryMock = vi.fn().mockResolvedValue(undefined)
const updateCategoryMock = vi.fn().mockResolvedValue(undefined)
const deleteCategoryMock = vi.fn().mockResolvedValue(undefined)

let sectionsData: SectionWithCategories[] = []

const chooseOption = async (
    user: ReturnType<typeof userEvent.setup>,
    label: RegExp,
    option: string,
) => {
    await user.click(screen.getByRole('combobox', { name: label }))
    await user.click(await screen.findByRole('option', { name: option }))
}

vi.mock('@/features/categories/hooks', () => ({
    useSections: () => ({
        data: sectionsData,
        isLoading: false,
        isError: false,
        error: null,
    }),
    useCreateSection: () => ({ mutateAsync: createSectionMock, isPending: false }),
    useUpdateSection: () => ({ mutateAsync: updateSectionMock, isPending: false }),
    useDeleteSection: () => ({ mutateAsync: deleteSectionMock, isPending: false }),
    useCreateCategory: () => ({ mutateAsync: createCategoryMock, isPending: false }),
    useUpdateCategory: () => ({ mutateAsync: updateCategoryMock, isPending: false }),
    useDeleteCategory: () => ({ mutateAsync: deleteCategoryMock, isPending: false }),
}))

describe('categories forms and actions', () => {
    beforeEach(() => {
        sectionsData = [createSectionWithCategories()]

        createSectionMock.mockClear()
        updateSectionMock.mockClear()
        deleteSectionMock.mockClear()
        createCategoryMock.mockClear()
        updateCategoryMock.mockClear()
        deleteCategoryMock.mockClear()
    })

    it('validates required fields in SectionForm', async () => {
        const user = userEvent.setup()
        const onSubmit = vi.fn()

        render(<SectionForm submitLabel="Create section" onSubmit={onSubmit} />)

        await user.click(screen.getByRole('button', { name: /create section/i }))

        expect(await screen.findByText(/section name is required/i)).toBeInTheDocument()
        expect(onSubmit).not.toHaveBeenCalled()
    })

    it('marks required section fields and disables them while saving', () => {
        render(<SectionForm submitLabel="Create section" isPending onSubmit={vi.fn()} />)

        expect(screen.getByLabelText(/section name/i)).toBeRequired()
        expect(screen.getByRole('radiogroup', { name: 'Color' })).toHaveAttribute(
            'aria-required',
            'true',
        )
        expect(screen.getByLabelText(/section name/i)).toBeDisabled()
        expect(screen.getByRole('radio', { name: 'Success color' })).toBeDisabled()
        expect(screen.getByRole('button', { name: /saving/i })).toBeDisabled()
    })

    it('loads and submits existing section name and color values', async () => {
        const user = userEvent.setup()
        const onSubmit = vi.fn()

        render(
            <SectionForm
                initialValues={{ name: 'Other', color: 'secondary' }}
                submitLabel="Save changes"
                onSubmit={onSubmit}
            />,
        )

        expect(screen.getByLabelText(/section name/i)).toHaveValue('Other')
        expect(screen.getByRole('radio', { name: 'Secondary color' })).toHaveAttribute(
            'aria-checked',
            'true',
        )
        await user.clear(screen.getByLabelText(/section name/i))
        await user.type(screen.getByLabelText(/section name/i), 'General')
        await user.click(screen.getByRole('radio', { name: 'Info color' }))
        await user.click(screen.getByRole('button', { name: 'Save changes' }))

        await waitFor(() => {
            expect(onSubmit).toHaveBeenCalledWith({ name: 'General', color: 'info' })
        })
    })

    it('validates required fields in CategoryForm', async () => {
        const user = userEvent.setup()
        const onSubmit = vi.fn()

        render(
            <CategoryForm
                sections={sectionsData}
                submitLabel="Create category"
                onSubmit={onSubmit}
            />,
        )

        await user.click(screen.getByRole('button', { name: /create category/i }))

        expect(await screen.findByText(/category name is required/i)).toBeInTheDocument()
        expect(screen.getByText(/section is required/i)).toBeInTheDocument()
        expect(onSubmit).not.toHaveBeenCalled()
    })

    it('marks category fields required and prevents edits while saving', () => {
        render(
            <CategoryForm
                sections={sectionsData}
                submitLabel="Create category"
                isPending
                onSubmit={vi.fn()}
            />,
        )

        expect(screen.getByLabelText(/category name/i)).toBeRequired()
        expect(screen.getByRole('radiogroup', { name: 'Icon' })).toHaveAttribute(
            'aria-required',
            'true',
        )
        expect(screen.getByRole('combobox', { name: /section/i })).toHaveAttribute(
            'aria-required',
            'true',
        )
        expect(screen.getByLabelText(/category name/i)).toBeDisabled()
        expect(screen.getByRole('radio', { name: 'Wallet' })).toBeDisabled()
        expect(screen.getByRole('combobox', { name: /section/i })).toBeDisabled()
        expect(screen.getByRole('button', { name: /saving/i })).toBeDisabled()
    })

    it('creating a section calls the section mutation', async () => {
        const user = userEvent.setup()

        const onSubmit = vi.fn().mockResolvedValue(undefined)

        render(<SectionForm submitLabel="Create section" onSubmit={onSubmit} />)

        await user.type(screen.getByLabelText(/section name/i), 'Home')
        await user.click(screen.getByRole('radio', { name: 'Info color' }))

        await user.click(screen.getByRole('button', { name: /create section/i }))

        await waitFor(() => {
            expect(onSubmit).toHaveBeenCalledWith({
                name: 'Home',
                color: 'info',
            })
        })
    })

    it('creating a category calls the category mutation', async () => {
        const user = userEvent.setup()

        const onSubmit = vi.fn().mockResolvedValue(undefined)

        render(
            <CategoryForm
                sections={sectionsData}
                submitLabel="Create category"
                onSubmit={onSubmit}
            />,
        )

        await user.type(screen.getByLabelText(/category name/i), 'Restaurants')
        await user.click(screen.getByRole('radio', { name: 'Dining' }))
        await chooseOption(user, /section/i, 'Food')

        await user.click(screen.getByRole('button', { name: /create category/i }))

        await waitFor(() => {
            expect(onSubmit).toHaveBeenCalledWith({
                name: 'Restaurants',
                icon: 'utensils',
                sectionId: 'section-1',
            })
        })
    })

    it('edits a category after its old section has been reassigned', async () => {
        const user = userEvent.setup()
        const onSubmit = vi.fn()
        const sectionId = 'section-other'
        const reassignedCategory = createCategory({ sectionId })
        const otherSection = createSectionWithCategories([reassignedCategory], {
            id: sectionId,
            name: 'Other',
            isSystem: true,
        })

        render(
            <CategoryForm
                sections={[otherSection]}
                initialValues={{
                    name: reassignedCategory.name,
                    icon: reassignedCategory.icon,
                    sectionId,
                }}
                submitLabel="Save changes"
                onSubmit={onSubmit}
            />,
        )

        expect(screen.getByRole('combobox', { name: /section/i })).toHaveTextContent('Other')
        await user.click(screen.getByRole('button', { name: 'Save changes' }))

        await waitFor(() => {
            expect(onSubmit).toHaveBeenCalledWith({
                name: reassignedCategory.name,
                icon: reassignedCategory.icon,
                sectionId,
            })
        })
    })

    it('edits a protected category while preserving its original section', async () => {
        const user = userEvent.setup()
        const onSubmit = vi.fn()
        const category = createCategory({
            id: 'default-category',
            name: 'Uncategorized',
            icon: 'coins',
            isSystem: true,
        })

        render(
            <CategoryForm
                sections={sectionsData}
                initialValues={{
                    name: category.name,
                    icon: category.icon,
                    sectionId: category.sectionId,
                }}
                isSystem
                submitLabel="Save changes"
                onSubmit={onSubmit}
            />,
        )

        expect(screen.getByLabelText(/category name/i)).toHaveValue('Uncategorized')
        expect(screen.getByRole('radio', { name: 'Coins' })).toHaveAttribute('aria-checked', 'true')
        const sectionSelect = screen.getByRole('combobox', { name: /section/i })
        expect(sectionSelect).toHaveTextContent('Food')
        expect(sectionSelect).toBeDisabled()
        await user.click(sectionSelect)
        expect(screen.queryByRole('option', { name: 'Food' })).not.toBeInTheDocument()

        await user.clear(screen.getByLabelText(/category name/i))
        await user.type(screen.getByLabelText(/category name/i), 'Miscellaneous')
        await user.click(screen.getByRole('radio', { name: 'Banknote' }))
        await user.click(screen.getByRole('button', { name: 'Save changes' }))

        await waitFor(() => {
            expect(onSubmit).toHaveBeenCalledWith({
                name: 'Miscellaneous',
                icon: 'banknote',
                sectionId: category.sectionId,
            })
        })
    })

    it('allows ordinary categories to move to another section', async () => {
        const user = userEvent.setup()
        const onSubmit = vi.fn()
        const otherSection = createSectionWithCategories([], {
            id: 'section-2',
            name: 'Home',
        })

        render(
            <CategoryForm
                sections={[...sectionsData, otherSection]}
                initialValues={{
                    name: 'Groceries',
                    icon: 'shopping-cart',
                    sectionId: 'section-1',
                }}
                submitLabel="Save changes"
                onSubmit={onSubmit}
            />,
        )

        const sectionSelect = screen.getByRole('combobox', { name: /section/i })
        expect(sectionSelect).toBeEnabled()
        await chooseOption(user, /section/i, 'Home')
        await user.click(screen.getByRole('button', { name: 'Save changes' }))

        await waitFor(() => {
            expect(onSubmit).toHaveBeenCalledWith({
                name: 'Groceries',
                icon: 'shopping-cart',
                sectionId: 'section-2',
            })
        })
    })

    it('allows categories to be assigned to the protected Other section', async () => {
        const user = userEvent.setup()
        const activeSection = createSectionWithCategories([], {
            id: 'section-active',
            name: 'Active',
        })
        const otherSection = createSectionWithCategories([], {
            id: 'section-other',
            name: 'Other',
            isSystem: true,
        })

        render(
            <CategoryForm
                sections={[activeSection, otherSection]}
                submitLabel="Create category"
                onSubmit={vi.fn()}
            />,
        )

        await user.click(screen.getByRole('combobox', { name: /section/i }))
        expect(await screen.findByRole('option', { name: 'Other' })).not.toHaveAttribute(
            'aria-disabled',
            'true',
        )
    })

    it('renders delete actions without submitting or validating forms', async () => {
        const user = userEvent.setup()
        const onDeleteCategory = vi.fn()
        const onDeleteSection = vi.fn()

        render(
            <>
                <SectionForm
                    initialValues={{ name: 'Food', color: 'success' }}
                    submitLabel="Save changes"
                    onSubmit={vi.fn()}
                    onDelete={onDeleteSection}
                />
                <CategoryForm
                    sections={sectionsData}
                    initialValues={{
                        name: 'Groceries',
                        icon: 'shopping-cart',
                        sectionId: 'section-1',
                    }}
                    submitLabel="Save changes"
                    onSubmit={vi.fn()}
                    onDelete={onDeleteCategory}
                />
            </>,
        )

        await user.click(screen.getByRole('button', { name: 'Delete section' }))
        await user.click(screen.getByRole('button', { name: 'Delete category' }))

        expect(onDeleteSection).toHaveBeenCalledTimes(1)
        expect(onDeleteCategory).toHaveBeenCalledTimes(1)
        expect(screen.queryByText(/section name is required/i)).not.toBeInTheDocument()
        expect(screen.queryByText(/category name is required/i)).not.toBeInTheDocument()
    })
})
