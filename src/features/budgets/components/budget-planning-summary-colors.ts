import type { BudgetSectionGroup } from '@/features/budgets/utils/group-budgets-by-section'

const LIGHTEST_PRIMARY_PERCENT = 48

export const getBudgetSectionColorMap = (sections: BudgetSectionGroup[]): Map<string, string> => {
    const chartSections = sections.filter((section) => section.totalPlanned > 0)

    return new Map(
        chartSections.map((section, index): [string, string] => {
            if (index === 0) return [section.sectionId, 'var(--primary)']

            const primaryPercent = Math.round(
                100 - (index / (chartSections.length - 1)) * (100 - LIGHTEST_PRIMARY_PERCENT),
            )
            return [
                section.sectionId,
                `color-mix(in srgb, var(--primary) ${primaryPercent}%, var(--card))`,
            ]
        }),
    )
}
