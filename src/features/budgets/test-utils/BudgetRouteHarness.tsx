import { Route, Routes } from 'react-router-dom'

import { BudgetsLayout } from '@/features/budgets/layouts/BudgetsLayout'
import { BudgetPlanPage } from '@/features/budgets/pages/BudgetPlanPage'
import { BudgetRemainingPage } from '@/features/budgets/pages/BudgetRemainingPage'

export const BudgetRouteHarness = () => (
    <Routes>
        <Route path="/budgets" element={<BudgetsLayout />}>
            <Route index element={<BudgetPlanPage />} />
            <Route path="remaining" element={<BudgetRemainingPage />} />
        </Route>
    </Routes>
)
