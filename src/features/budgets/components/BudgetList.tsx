import type { Budget } from '@/features/budgets/types/budget.types'
import type { BudgetSectionGroup } from '@/features/budgets/utils/group-budgets-by-section'

import { BudgetRemainingSectionCard } from './BudgetRemainingSectionCard'
import { BudgetSectionCard } from './BudgetSectionCard'

type BudgetListProps =
    | {
          sections: BudgetSectionGroup[]
          view: 'plan'
          onEdit: (budget: Budget) => void
          onAddCategory: (sectionId: string) => void
          onEditSection?: (sectionId: string) => void
      }
    | {
          sections: BudgetSectionGroup[]
          view: 'remaining'
          onSelectBudget: (budget: Budget) => void
      }

export const BudgetList = (props: BudgetListProps) => {
    return (
        <ul aria-label="Budget sections" className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {props.sections.map((section) => (
                <li key={section.sectionId} className="min-w-0">
                    {props.view === 'remaining' ? (
                        <BudgetRemainingSectionCard
                            section={section}
                            onSelectBudget={props.onSelectBudget}
                        />
                    ) : (
                        <BudgetSectionCard
                            section={section}
                            onEdit={props.onEdit}
                            onAddCategory={props.onAddCategory}
                            onEditSection={props.onEditSection}
                        />
                    )}
                </li>
            ))}
        </ul>
    )
}

export default BudgetList
