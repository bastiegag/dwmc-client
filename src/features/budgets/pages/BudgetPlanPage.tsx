import { Alert, Button } from '@/components/ui'

import { BudgetDialog } from '@/features/budgets/components/BudgetDialog'
import { BudgetList } from '@/features/budgets/components/BudgetList'
import { BudgetPlanningSummary } from '@/features/budgets/components/BudgetPlanningSummary'
import { BudgetSectionDialog } from '@/features/budgets/components/BudgetSectionDialog'
import EmptyBudgetsState from '@/features/budgets/components/EmptyBudgetsState'
import { useBudgetPlan } from '@/features/budgets/hooks/use-budget-plan'

export const BudgetPlanPage = () => {
    const plan = useBudgetPlan()

    return (
        <section className="space-y-4" aria-label="Budget plan page">
            {plan.hasPlanData ? <BudgetPlanningSummary sections={plan.groupedSections} /> : null}
            {plan.hasPlanData && plan.groupedSections.length > 0 ? (
                <BudgetList
                    sections={plan.groupedSections}
                    view="plan"
                    onEdit={plan.openEdit}
                    onAddCategory={(sectionId) => {
                        const section = plan.groupedSections.find(
                            (item) => item.sectionId === sectionId,
                        )
                        if (section) {
                            plan.openCreate({
                                id: section.sectionId,
                                name: section.sectionName,
                                month: plan.month,
                            })
                        }
                    }}
                    onEditSection={plan.openEditSection}
                />
            ) : null}
            {plan.hasNoBudgets && plan.groupedSections.length === 0 ? (
                <EmptyBudgetsState month={plan.month} />
            ) : null}
            {plan.hasPlanData ? (
                <div className="flex justify-center">
                    <Button onClick={plan.openAddSection}>Add section</Button>
                </div>
            ) : null}

            {plan.categorySectionsQuery.isError ? (
                <Alert
                    variant="warning"
                    role="status"
                    title="Could not load categories"
                    description="Existing budgets remain available, but category choices may be incomplete."
                    action={{
                        label: 'Retry',
                        disabled: plan.categorySectionsQuery.isFetching,
                        onClick: () => void plan.categorySectionsQuery.refetch(),
                    }}
                    className="mb-0"
                />
            ) : null}

            <BudgetDialog
                open={plan.isDialogOpen}
                mode={plan.activeBudget ? 'edit' : 'create'}
                sections={plan.dialogCategorySections}
                budgetSections={plan.dialogBudgetSections}
                budgetSectionName={plan.dialogSectionName}
                categoryName={plan.activeBudget?.category.name}
                initialValues={plan.dialogInitialValues}
                defaultMonth={plan.dialogMonth}
                existingBudgets={plan.dialogBudgetsQuery.data}
                editingBudgetId={plan.activeBudget?.id}
                isCategoriesLoading={plan.categorySectionsQuery.isLoading}
                isBudgetsFetching={plan.dialogBudgetsQuery.isFetching}
                isBudgetsError={plan.dialogBudgetsQuery.isError}
                onRetryBudgets={() => void plan.dialogBudgetsQuery.refetch()}
                hasBudgetSectionsData={plan.dialogBudgetSectionsQuery.data !== undefined}
                isBudgetSectionsFetching={plan.dialogBudgetSectionsQuery.isFetching}
                isBudgetSectionsError={plan.dialogBudgetSectionsQuery.isError}
                onRetryBudgetSections={() => void plan.dialogBudgetSectionsQuery.refetch()}
                isPending={plan.isPending}
                isDeletePending={plan.isDeletePending}
                errorMessage={plan.formError}
                onOpenChange={plan.handleDialogOpenChange}
                onSubmit={plan.handleSubmit}
                onDelete={plan.activeBudget ? plan.handleDelete : undefined}
            />

            <BudgetSectionDialog
                open={plan.isSectionDialogOpen}
                mode={plan.activeSection ? 'edit' : 'create'}
                initialValues={plan.sectionInitialValues}
                canDelete={plan.canDeleteSection}
                isPending={plan.isSectionPending}
                isDeletePending={plan.isDeleteSectionPending}
                errorMessage={plan.sectionFormError}
                onOpenChange={plan.handleSectionDialogOpenChange}
                onSubmit={plan.handleSectionSubmit}
                onDelete={plan.activeSection ? plan.handleDeleteSection : undefined}
            />
        </section>
    )
}

export default BudgetPlanPage
