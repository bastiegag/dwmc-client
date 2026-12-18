import { type Budget, type BudgetSection } from '@/features/budgets/types/budget.types'

import { fromMoneyCents, toMoneyCents } from '@/shared/money'

export type BudgetSectionGroup = {
    sectionId: string
    sectionName: string
    budgets: Budget[]
    totalPlanned: number
    totalSpent: number
    totalRemaining: number
}

const collator = new Intl.Collator('en', { sensitivity: 'base' })

const compareByNameAndId = (
    left: { name: string; id: string },
    right: { name: string; id: string },
) => collator.compare(left.name, right.name) || left.id.localeCompare(right.id)

const sumMoney = (values: number[]) =>
    fromMoneyCents(values.reduce((total, value) => total + toMoneyCents(value), 0n))

export const groupBudgetsBySection = (
    budgets: Budget[],
    sections: BudgetSection[] = [],
): BudgetSectionGroup[] => {
    const groups = new Map<string, BudgetSectionGroup>()
    const sectionById = new Map(sections.map((section) => [section.id, section]))

    for (const section of sections) {
        groups.set(section.id, {
            sectionId: section.id,
            sectionName: section.name,
            budgets: [],
            totalPlanned: 0,
            totalSpent: 0,
            totalRemaining: 0,
        })
    }

    for (const budget of budgets) {
        const sectionId = budget.budgetSectionId
        const sectionSummary = sectionById.get(sectionId)
        const existing = groups.get(sectionId)
        const group =
            existing ??
            ({
                sectionId,
                sectionName: sectionSummary?.name ?? budget.budgetSection.name,
                budgets: [],
                totalPlanned: 0,
                totalSpent: 0,
                totalRemaining: 0,
            } satisfies BudgetSectionGroup)

        group.budgets.push(budget)
        groups.set(sectionId, group)
    }

    return [...groups.values()]
        .map((group) => {
            const orderedBudgets = [...group.budgets].sort((left, right) =>
                compareByNameAndId(
                    { name: left.category.name, id: left.category.id },
                    { name: right.category.name, id: right.category.id },
                ),
            )

            return {
                ...group,
                budgets: orderedBudgets,
                totalPlanned: sumMoney(orderedBudgets.map((budget) => budget.amount)),
                totalSpent: sumMoney(orderedBudgets.map((budget) => budget.spent)),
                totalRemaining: sumMoney(orderedBudgets.map((budget) => budget.remaining)),
            }
        })
        .sort((left, right) =>
            compareByNameAndId(
                { name: left.sectionName, id: left.sectionId },
                { name: right.sectionName, id: right.sectionId },
            ),
        )
}
