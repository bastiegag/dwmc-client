import { useCallback, useMemo, useState } from 'react'

import { QueryState } from '@/components/feedback'
import { PageHeader } from '@/components/layout'
import { Alert, Button } from '@/components/ui'

import {
    CategoryDialog,
    EmptyCategoriesState,
    SectionDialog,
    SectionList,
} from '@/features/categories/components'
import {
    useCreateCategory,
    useCreateSection,
    useDeleteCategory,
    useDeleteSection,
    useSections,
    useUpdateCategory,
    useUpdateSection,
} from '@/features/categories/hooks'
import {
    type CategoryFormSubmitValues,
    type CategoryFormValues,
    type SectionFormValues,
} from '@/features/categories/schemas'
import type { Category, SectionWithCategories } from '@/features/categories/types'

import { getErrorMessage } from '@/shared/errors'

export const CategoriesPage = () => {
    const sectionsQuery = useSections()

    const createSectionMutation = useCreateSection()
    const updateSectionMutation = useUpdateSection()
    const deleteSectionMutation = useDeleteSection()

    const createCategoryMutation = useCreateCategory()
    const updateCategoryMutation = useUpdateCategory()
    const deleteCategoryMutation = useDeleteCategory()

    const [isSectionDialogOpen, setSectionDialogOpen] = useState(false)
    const [isCategoryDialogOpen, setCategoryDialogOpen] = useState(false)

    const [activeSection, setActiveSection] = useState<SectionWithCategories | null>(null)
    const [activeCategory, setActiveCategory] = useState<Category | null>(null)
    const [createCategorySectionId, setCreateCategorySectionId] = useState<string | null>(null)

    const [sectionFormError, setSectionFormError] = useState<string | null>(null)
    const [categoryFormError, setCategoryFormError] = useState<string | null>(null)

    const sections = sectionsQuery.data ?? []
    const hasSectionsData = sectionsQuery.data !== undefined

    const openCreateSection = useCallback(() => {
        setActiveSection(null)
        setSectionFormError(null)
        setSectionDialogOpen(true)
    }, [])

    const openCreateCategory = useCallback((sectionId: string) => {
        setActiveCategory(null)
        setCreateCategorySectionId(sectionId)
        setCategoryFormError(null)
        setCategoryDialogOpen(true)
    }, [])

    const sectionInitialValues = useMemo<SectionFormValues | undefined>(() => {
        if (!activeSection) return undefined

        return {
            name: activeSection.name,
            color: activeSection.color,
        }
    }, [activeSection])

    const categoryInitialValues = useMemo<CategoryFormValues | undefined>(() => {
        if (!activeCategory) {
            return createCategorySectionId
                ? { name: '', icon: 'shopping-cart', sectionId: createCategorySectionId }
                : undefined
        }

        return {
            name: activeCategory.name,
            icon: activeCategory.icon,
            sectionId: activeCategory.sectionId,
        }
    }, [activeCategory, createCategorySectionId])

    const closeSectionDialog = () => {
        setSectionDialogOpen(false)
        setActiveSection(null)
        setSectionFormError(null)
    }

    const closeCategoryDialog = () => {
        setCategoryDialogOpen(false)
        setActiveCategory(null)
        setCreateCategorySectionId(null)
        setCategoryFormError(null)
    }

    const handleSectionSubmit = async (values: SectionFormValues) => {
        try {
            if (activeSection) {
                await updateSectionMutation.mutateAsync({
                    id: activeSection.id,
                    input: values,
                })
            } else {
                await createSectionMutation.mutateAsync(values)
            }

            closeSectionDialog()
        } catch (error) {
            setSectionFormError(getErrorMessage(error, 'Unable to save section. Please try again.'))
        }
    }

    const handleCategorySubmit = async (values: CategoryFormSubmitValues) => {
        try {
            if (activeCategory) {
                await updateCategoryMutation.mutateAsync({
                    id: activeCategory.id,
                    input: values,
                })
            } else {
                if (!('sectionId' in values)) {
                    throw new Error('A section is required to create a category.')
                }
                await createCategoryMutation.mutateAsync(values)
            }

            closeCategoryDialog()
        } catch (error) {
            setCategoryFormError(
                getErrorMessage(error, 'Unable to save category. Please try again.'),
            )
        }
    }

    const handleDeleteSection = async () => {
        if (!activeSection) throw new Error('No section selected for deletion.')
        if (activeSection.isSystem) throw new Error('Protected sections cannot be deleted.')
        await deleteSectionMutation.mutateAsync(activeSection.id)
        closeSectionDialog()
    }

    const handleDeleteCategory = async () => {
        if (!activeCategory) throw new Error('No category selected for deletion.')
        if (activeCategory.isSystem) throw new Error('Protected categories cannot be deleted.')
        await deleteCategoryMutation.mutateAsync(activeCategory.id)
        closeCategoryDialog()
    }

    return (
        <section className="space-y-6" aria-labelledby="categories-heading">
            <PageHeader
                id="categories-heading"
                title="Categories"
                description="Manage your categories and sections."
                className="max-w-4xl"
                actionsClassName="w-full sm:w-auto"
                actions={
                    <Button
                        type="button"
                        variant="outlined"
                        className="min-h-11 w-full sm:w-auto"
                        onClick={openCreateSection}
                    >
                        Add section
                    </Button>
                }
            />

            <QueryState
                isLoading={sectionsQuery.isLoading && !hasSectionsData}
                isError={sectionsQuery.isError && !hasSectionsData}
                loadingLabel="Loading categories"
                errorTitle="Could not load categories"
                errorMessage={getErrorMessage(sectionsQuery.error, '')}
                fallbackErrorMessage="Please refresh and try again in a moment."
                onRetry={() => void sectionsQuery.refetch()}
            />

            {sectionsQuery.isError && hasSectionsData ? (
                <Alert
                    variant="warning"
                    role="status"
                    title="Category list refresh failed"
                    description={
                        getErrorMessage(sectionsQuery.error, '') || 'Please try again in a moment.'
                    }
                    action={{
                        label: 'Retry',
                        disabled: sectionsQuery.isFetching,
                        onClick: () => void sectionsQuery.refetch(),
                    }}
                />
            ) : null}

            {hasSectionsData && sections.length === 0 ? <EmptyCategoriesState /> : null}

            {hasSectionsData && sections.length > 0 ? (
                <div className="max-w-4xl">
                    <SectionList
                        sections={sections}
                        onEditSection={(section) => {
                            setActiveSection(section)
                            setSectionFormError(null)
                            setSectionDialogOpen(true)
                        }}
                        onAddCategory={openCreateCategory}
                        onEditCategory={(category) => {
                            setActiveCategory(category)
                            setCreateCategorySectionId(null)
                            setCategoryFormError(null)
                            setCategoryDialogOpen(true)
                        }}
                    />
                </div>
            ) : null}
            <SectionDialog
                open={isSectionDialogOpen}
                mode={activeSection ? 'edit' : 'create'}
                initialValues={sectionInitialValues}
                deleteEntity={activeSection ?? undefined}
                isPending={createSectionMutation.isPending || updateSectionMutation.isPending}
                isDeletePending={deleteSectionMutation.isPending}
                errorMessage={sectionFormError}
                onOpenChange={(open) => {
                    if (!open) {
                        closeSectionDialog()
                    }
                }}
                onSubmit={handleSectionSubmit}
                onDelete={
                    activeSection && !activeSection.isSystem ? handleDeleteSection : undefined
                }
            />

            <CategoryDialog
                open={isCategoryDialogOpen}
                mode={activeCategory ? 'edit' : 'create'}
                sections={sections}
                initialValues={categoryInitialValues}
                deleteEntity={activeCategory ?? undefined}
                isPending={createCategoryMutation.isPending || updateCategoryMutation.isPending}
                isDeletePending={deleteCategoryMutation.isPending}
                errorMessage={categoryFormError}
                onOpenChange={(open) => {
                    if (!open) {
                        closeCategoryDialog()
                    }
                }}
                onSubmit={handleCategorySubmit}
                onDelete={
                    activeCategory && !activeCategory.isSystem ? handleDeleteCategory : undefined
                }
            />
        </section>
    )
}
