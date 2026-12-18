import { useState } from 'react'

import { BudgetCategoryDetailsDialog } from '@/features/budgets/components/BudgetCategoryDetailsDialog'
import { BudgetList } from '@/features/budgets/components/BudgetList'
import { BudgetRemainingSummary } from '@/features/budgets/components/BudgetRemainingSummary'
import EmptyBudgetsState from '@/features/budgets/components/EmptyBudgetsState'
import { useBudgetsLayoutContext } from '@/features/budgets/layouts/budgets-layout-context'

export const BudgetRemainingPage = () => {
    const { budgets, groupedSections, hasNoBudgets, hasPlanData, month, remainingSections } =
        useBudgetsLayoutContext()
    const [detailsBudgetId, setDetailsBudgetId] = useState<string | null>(null)
    const detailsBudget = budgets.find((budget) => budget.id === detailsBudgetId) ?? null

    return (
        <section className="space-y-4" aria-label="Budget remaining page">
            {hasPlanData ? <BudgetRemainingSummary sections={groupedSections} /> : null}
            {hasPlanData && remainingSections.length > 0 ? (
                <BudgetList
                    sections={remainingSections}
                    view="remaining"
                    onSelectBudget={(budget) => setDetailsBudgetId(budget.id)}
                />
            ) : null}
            {hasNoBudgets ? <EmptyBudgetsState month={month} readOnly /> : null}
            {detailsBudget ? (
                <BudgetCategoryDetailsDialog
                    budget={detailsBudget}
                    onOpenChange={(open) => {
                        if (!open) setDetailsBudgetId(null)
                    }}
                />
            ) : null}
        </section>
    )
}

export default BudgetRemainingPage
