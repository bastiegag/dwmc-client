import { useOutletContext } from 'react-router-dom'

import type { BudgetMonthData } from '@/features/budgets/hooks/use-budget-month-data'

export type BudgetsLayoutContext = BudgetMonthData

export const useBudgetsLayoutContext = () => {
    const context = useOutletContext<BudgetsLayoutContext | undefined>()
    if (!context) {
        throw new Error('Budget pages must be rendered inside BudgetsLayout.')
    }
    return context
}
