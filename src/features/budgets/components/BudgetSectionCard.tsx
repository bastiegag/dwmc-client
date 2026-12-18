import { Pencil, Plus } from 'lucide-react'

import { Button, Card } from '@/components/ui'

import type { Budget } from '@/features/budgets/types/budget.types'
import type { BudgetSectionGroup } from '@/features/budgets/utils/group-budgets-by-section'

import { BudgetCategoryItem } from './BudgetCategoryItem'

type BudgetSectionCardProps = {
    section: BudgetSectionGroup
    onEdit: (budget: Budget) => void
    onAddCategory: (sectionId: string) => void
    onEditSection?: (sectionId: string) => void
}

export const BudgetSectionCard = ({
    section,
    onEdit,
    onAddCategory,
    onEditSection,
}: BudgetSectionCardProps) => {
    return (
        <Card className="min-w-0">
            <section aria-labelledby={`budget-section-${section.sectionId}`}>
                <header>
                    <h2
                        id={`budget-section-${section.sectionId}`}
                        className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 break-words text-base font-semibold leading-6"
                    >
                        {onEditSection ? (
                            <button
                                type="button"
                                className="inline-flex min-h-11 min-w-0 max-w-full shrink whitespace-normal items-center gap-1.5 rounded-md text-left transition-colors hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-card motion-reduce:transition-none"
                                aria-label={`Edit ${section.sectionName} budget section`}
                                onClick={() => onEditSection(section.sectionId)}
                            >
                                <span className="min-w-0 break-words">{section.sectionName}</span>
                                <Pencil className="size-3.5 shrink-0" aria-hidden="true" />
                            </button>
                        ) : (
                            section.sectionName
                        )}
                    </h2>
                </header>

                {section.budgets.length > 0 ? (
                    <ul
                        aria-label={`${section.sectionName} budget categories`}
                        className="mt-3 space-y-1"
                    >
                        {section.budgets.map((budget) => (
                            <BudgetCategoryItem key={budget.id} budget={budget} onEdit={onEdit} />
                        ))}
                    </ul>
                ) : (
                    <p className="py-5 text-center text-sm text-muted-foreground">
                        No budgets in this section yet.
                    </p>
                )}

                <div className="mt-2">
                    <Button
                        type="button"
                        variant="link"
                        className="min-h-11 w-full justify-start"
                        aria-label={`Add category to ${section.sectionName} budget`}
                        onClick={() => onAddCategory(section.sectionId)}
                    >
                        <Plus aria-hidden="true" />
                        Add category
                    </Button>
                </div>
            </section>
        </Card>
    )
}
