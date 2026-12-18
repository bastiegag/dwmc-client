import type { RenderOptions } from '@testing-library/react'
import type { ReactElement } from 'react'

import { render as renderTestApp } from '@/test/utils/render'

type BudgetRouteRenderOptions = Omit<RenderOptions, 'wrapper'> & {
    initialEntries?: string[]
}

export const renderBudgetRoutes = (ui: ReactElement, options: BudgetRouteRenderOptions = {}) => {
    const { initialEntries = ['/budgets?month=2026-06'], ...renderOptions } = options
    return renderTestApp(ui, { initialEntries, ...renderOptions })
}
