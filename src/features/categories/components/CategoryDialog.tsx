import { useState } from 'react'

import { ConfirmDialog, FormDrawer } from '@/components/ui'

import type { CategoryFormSubmitValues, CategoryFormValues } from '@/features/categories/schemas'
import type { Category, SectionWithCategories } from '@/features/categories/types'

import { CategoryForm } from './CategoryForm'

type CategoryDialogProps = {
    open: boolean
    mode: 'create' | 'edit'
    sections: SectionWithCategories[]
    initialValues?: CategoryFormValues
    deleteEntity?: Category
    isPending?: boolean
    isDeletePending?: boolean
    errorMessage?: string | null
    onOpenChange: (open: boolean) => void
    onSubmit: (values: CategoryFormSubmitValues) => Promise<void> | void
    onDelete?: () => Promise<void> | void
}

export const CategoryDialog = ({
    open,
    mode,
    sections,
    initialValues,
    deleteEntity,
    isPending,
    isDeletePending = false,
    errorMessage,
    onOpenChange,
    onSubmit,
    onDelete,
}: CategoryDialogProps) => {
    const [isDeleteConfirmOpen, setDeleteConfirmOpen] = useState(false)
    const title = mode === 'create' ? 'Create category' : 'Edit category'
    const isSystem = mode === 'edit' && Boolean(deleteEntity?.isSystem)
    const canDelete = mode === 'edit' && deleteEntity && !deleteEntity.isSystem && onDelete
    const preventClose = Boolean(isPending || isDeletePending)

    const handleOpenChange = (nextOpen: boolean) => {
        if (!nextOpen && preventClose) return
        onOpenChange(nextOpen)
    }

    return (
        <>
            <FormDrawer
                open={open}
                onOpenChange={handleOpenChange}
                preventClose={preventClose}
                title={title}
                description={
                    isSystem
                        ? 'This is your default category. It cannot be deleted or moved to another section.'
                        : 'Enter the category details and submit the form.'
                }
                closeLabel="Close category dialog"
                className="lg:max-w-md"
            >
                <CategoryForm
                    sections={sections}
                    initialValues={initialValues}
                    isSystem={isSystem}
                    submitLabel={mode === 'create' ? 'Create category' : 'Save changes'}
                    isPending={isPending}
                    isDeletePending={isDeletePending}
                    errorMessage={errorMessage}
                    onSubmit={onSubmit}
                    onDelete={canDelete ? () => setDeleteConfirmOpen(true) : undefined}
                />
            </FormDrawer>
            {open && canDelete ? (
                <ConfirmDialog
                    key={deleteEntity.id}
                    open={isDeleteConfirmOpen}
                    onOpenChange={setDeleteConfirmOpen}
                    title="Delete category?"
                    description="Transactions using this category will be moved to your default category. Associated budgets will be permanently deleted. This action cannot be undone."
                    confirmLabel="Delete category"
                    pendingLabel="Deleting..."
                    errorFallback="Unable to delete category. Please try again."
                    variant="destructive"
                    onConfirm={onDelete}
                />
            ) : null}
        </>
    )
}
