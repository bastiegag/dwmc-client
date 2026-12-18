import { useMemo, useState } from 'react'

import { ConfirmDialog, FormDrawer } from '@/components/ui'

import {
    type BudgetFormInput,
    type BudgetFormValues,
} from '@/features/budgets/schemas/budget.schema'
import { type Budget, type BudgetSection } from '@/features/budgets/types/budget.types'
import type { SectionWithCategories } from '@/features/categories'

import { BudgetForm } from './BudgetForm'

type Props = {
    open: boolean
    mode: 'create' | 'edit'
    sections: SectionWithCategories[]
    budgetSections: Pick<BudgetSection, 'id' | 'name' | 'month'>[]
    initialValues?: BudgetFormInput
    categoryName?: string
    budgetSectionName?: string
    defaultMonth: string
    existingBudgets?: Budget[]
    editingBudgetId?: string
    isPending?: boolean
    isDeletePending?: boolean
    isCategoriesLoading?: boolean
    isBudgetsFetching?: boolean
    isBudgetsError?: boolean
    hasBudgetSectionsData?: boolean
    isBudgetSectionsFetching?: boolean
    isBudgetSectionsError?: boolean
    onRetryBudgets?: () => void
    onRetryBudgetSections?: () => void
    errorMessage?: string | null
    onOpenChange: (open: boolean) => void
    onSubmit: (values: BudgetFormValues) => Promise<void> | void
    onDelete?: () => Promise<void> | void
}

export const BudgetDialog = ({
    open,
    mode,
    sections,
    budgetSections,
    initialValues,
    categoryName,
    budgetSectionName,
    defaultMonth,
    existingBudgets,
    editingBudgetId,
    isPending = false,
    isDeletePending = false,
    isCategoriesLoading,
    isBudgetsFetching,
    isBudgetsError,
    hasBudgetSectionsData,
    isBudgetSectionsFetching,
    isBudgetSectionsError,
    onRetryBudgets,
    onRetryBudgetSections,
    errorMessage,
    onOpenChange,
    onSubmit,
    onDelete,
}: Props) => {
    const [isDeleteConfirmOpen, setDeleteConfirmOpen] = useState(false)
    const [selectedBudgetSection, setSelectedBudgetSection] = useState<{
        name: string | undefined
        baseId: string
    }>()
    const titleBase = mode === 'create' ? 'New Budget' : (categoryName ?? 'Edit budget')

    const values = useMemo(
        () =>
            initialValues ?? {
                categoryId: '',
                budgetSectionId: '',
                month: defaultMonth,
                amount: '0',
            },
        [defaultMonth, initialValues],
    )
    const initialBudgetSectionName = budgetSections.find(
        (section) => section.id === values.budgetSectionId,
    )?.name

    const sectionName =
        selectedBudgetSection?.baseId === values.budgetSectionId
            ? selectedBudgetSection.name
            : (initialBudgetSectionName ?? budgetSectionName)
    const title = sectionName ? `${titleBase} — ${sectionName}` : titleBase

    const handleOpenChange = (nextOpen: boolean) => {
        if (!nextOpen && (isPending || isDeletePending)) return
        if (!nextOpen) setSelectedBudgetSection(undefined)
        onOpenChange(nextOpen)
    }

    return (
        <>
            <FormDrawer
                open={open}
                onOpenChange={handleOpenChange}
                preventClose={isPending || isDeletePending}
                title={title}
                description="Set a monthly spending target for a category."
                closeLabel="Close budget dialog"
                className="lg:max-w-md"
            >
                <BudgetForm
                    sections={sections}
                    budgetSections={budgetSections}
                    initialValues={values}
                    submitLabel={mode === 'create' ? 'Create budget' : 'Save changes'}
                    allowBudgetSectionChange={mode === 'edit'}
                    existingBudgets={existingBudgets}
                    editingBudgetId={editingBudgetId}
                    isPending={isPending}
                    isDeletePending={isDeletePending}
                    isCategoriesLoading={isCategoriesLoading}
                    isBudgetsFetching={isBudgetsFetching}
                    isBudgetsError={isBudgetsError}
                    hasBudgetSectionsData={hasBudgetSectionsData}
                    isBudgetSectionsFetching={isBudgetSectionsFetching}
                    isBudgetSectionsError={isBudgetSectionsError}
                    onRetryBudgets={onRetryBudgets}
                    onRetryBudgetSections={onRetryBudgetSections}
                    onBudgetSectionChange={(sectionId) => {
                        setSelectedBudgetSection({
                            name: budgetSections.find((section) => section.id === sectionId)?.name,
                            baseId: values.budgetSectionId,
                        })
                    }}
                    errorMessage={errorMessage}
                    onDelete={onDelete ? () => setDeleteConfirmOpen(true) : undefined}
                    onSubmit={onSubmit}
                />
            </FormDrawer>
            {onDelete ? (
                <ConfirmDialog
                    open={isDeleteConfirmOpen}
                    onOpenChange={setDeleteConfirmOpen}
                    title="Delete budget?"
                    description="This budget will be permanently deleted. Your transactions will not be affected."
                    confirmLabel="Delete budget"
                    pendingLabel="Deleting..."
                    errorFallback="Unable to delete budget. Please try again."
                    variant="destructive"
                    onConfirm={onDelete}
                />
            ) : null}
        </>
    )
}

export default BudgetDialog
