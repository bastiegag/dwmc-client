import { useState } from 'react'

import { ConfirmDialog, FormDrawer } from '@/components/ui'

import type {
    BudgetSectionFormInput,
    BudgetSectionFormValues,
} from '@/features/budgets/schemas/budget.schema'

import { BudgetSectionForm } from './BudgetSectionForm'

type Props = {
    open: boolean
    mode: 'create' | 'edit'
    initialValues: BudgetSectionFormInput
    canDelete?: boolean
    isPending?: boolean
    isDeletePending?: boolean
    errorMessage?: string | null
    onOpenChange: (open: boolean) => void
    onSubmit: (values: BudgetSectionFormValues) => Promise<void> | void
    onDelete?: () => Promise<void> | void
}

export const BudgetSectionDialog = ({
    open,
    mode,
    initialValues,
    canDelete = false,
    isPending = false,
    isDeletePending = false,
    errorMessage,
    onOpenChange,
    onSubmit,
    onDelete,
}: Props) => {
    const [isDeleteConfirmOpen, setDeleteConfirmOpen] = useState(false)
    const title = mode === 'create' ? 'Add budget section' : 'Edit budget section'

    return (
        <>
            <FormDrawer
                open={open}
                onOpenChange={onOpenChange}
                preventClose={isPending || isDeletePending}
                title={title}
                description={
                    mode === 'create'
                        ? 'Create a section for this month’s budget plan.'
                        : 'Rename or remove this budget section.'
                }
                closeLabel="Close budget section form"
                className="lg:max-w-md"
            >
                <BudgetSectionForm
                    initialValues={initialValues}
                    mode={mode}
                    isPending={isPending}
                    isDeletePending={isDeletePending}
                    errorMessage={errorMessage}
                    canDelete={canDelete}
                    onCancel={() => onOpenChange(false)}
                    onDelete={onDelete ? () => setDeleteConfirmOpen(true) : undefined}
                    onSubmit={onSubmit}
                />
            </FormDrawer>
            {onDelete ? (
                <ConfirmDialog
                    open={isDeleteConfirmOpen}
                    onOpenChange={setDeleteConfirmOpen}
                    title="Delete budget section?"
                    description="Only empty budget sections can be deleted. Budgets will never be deleted with a section."
                    confirmLabel="Delete section"
                    pendingLabel="Deleting..."
                    errorFallback="Unable to delete budget section. It may still contain budgets."
                    variant="destructive"
                    onConfirm={onDelete}
                />
            ) : null}
        </>
    )
}
