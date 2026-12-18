import { useState } from 'react'

import { ConfirmDialog, FormDrawer } from '@/components/ui'

import type { SectionFormValues } from '@/features/categories/schemas'
import type { SectionWithCategories } from '@/features/categories/types'

import { SectionForm } from './SectionForm'

type SectionDialogProps = {
    open: boolean
    mode: 'create' | 'edit'
    initialValues?: SectionFormValues
    deleteEntity?: SectionWithCategories
    isPending?: boolean
    isDeletePending?: boolean
    errorMessage?: string | null
    onOpenChange: (open: boolean) => void
    onSubmit: (values: SectionFormValues) => Promise<void> | void
    onDelete?: () => Promise<void> | void
}

export const SectionDialog = ({
    open,
    mode,
    initialValues,
    deleteEntity,
    isPending,
    isDeletePending = false,
    errorMessage,
    onOpenChange,
    onSubmit,
    onDelete,
}: SectionDialogProps) => {
    const [isDeleteConfirmOpen, setDeleteConfirmOpen] = useState(false)
    const title = mode === 'create' ? 'Create section' : 'Edit section'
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
                        ? 'This is your default section. It cannot be deleted.'
                        : 'Enter the section details and submit the form.'
                }
                closeLabel="Close section dialog"
                className="lg:max-w-md"
            >
                <SectionForm
                    initialValues={initialValues}
                    submitLabel={mode === 'create' ? 'Create section' : 'Save changes'}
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
                    title="Delete section?"
                    description="Categories in this section will be moved to your default section. This action cannot be undone."
                    confirmLabel="Delete section"
                    pendingLabel="Deleting..."
                    errorFallback="Unable to delete section. Please try again."
                    variant="destructive"
                    onConfirm={onDelete}
                />
            ) : null}
        </>
    )
}
