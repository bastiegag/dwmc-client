import { describe, expect, it } from 'vitest'

import { createBudget, createBudgetSection } from '@/test/fixtures/domain'

import { groupBudgetsBySection } from './group-budgets-by-section'

describe('groupBudgetsBySection', () => {
    it('groups by independent budget section and orders sections and categories deterministically', () => {
        const groceries = createBudget({
            id: 'budget-groceries',
            budgetSectionId: 'budget-section-needs',
            budgetSection: {
                id: 'budget-section-needs',
                name: 'Needs',
                month: '2026-06',
            },
            category: {
                ...createBudget().category,
                id: 'category-groceries',
                name: 'Groceries',
                section: { id: 'section-needs', name: 'Needs', color: 'secondary' },
            },
        })
        const dining = createBudget({
            id: 'budget-dining',
            budgetSectionId: 'budget-section-needs',
            budgetSection: groceries.budgetSection,
            category: {
                ...groceries.category,
                id: 'category-dining',
                name: 'Dining',
            },
        })
        const wants = createBudget({
            id: 'budget-wants',
            budgetSectionId: 'budget-section-wants',
            budgetSection: {
                id: 'budget-section-wants',
                name: 'Wants',
                month: '2026-06',
            },
            category: {
                ...groceries.category,
                id: 'category-wants',
                section: { id: 'section-wants', name: 'Wants', color: 'warning' },
            },
        })

        const groups = groupBudgetsBySection([groceries, wants, dining])

        expect(groups.map(({ sectionId }) => sectionId)).toEqual([
            'budget-section-needs',
            'budget-section-wants',
        ])
        expect(groups[0].budgets.map(({ category }) => category.name)).toEqual([
            'Dining',
            'Groceries',
        ])
    })

    it('uses persisted section names and includes persisted empty sections', () => {
        const budget = createBudget({
            budgetSectionId: 'budget-section-existing',
            budgetSection: {
                id: 'budget-section-existing',
                name: 'Fallback name',
                month: '2026-06',
            },
            category: {
                ...createBudget().category,
                section: { id: 'category-section', name: 'Food', color: 'success' },
            },
        })
        const sections = [
            createBudgetSection({
                id: 'budget-section-empty',
                name: 'A new plan section',
            }),
            createBudgetSection({
                id: 'budget-section-existing',
                name: 'Persisted name',
            }),
        ]

        const groups = groupBudgetsBySection([budget], sections)

        expect(groups.map(({ sectionName }) => sectionName)).toEqual([
            'A new plan section',
            'Persisted name',
        ])
        expect(groups[1].budgets).toEqual([budget])
    })

    it('sums planned, spent, and remaining amounts at cent precision', () => {
        const groups = groupBudgetsBySection([
            createBudget({ amount: 0.1, spent: 0.05, remaining: 0.05 }),
            createBudget({
                id: 'budget-2',
                amount: 0.2,
                spent: 0.1,
                remaining: 0.1,
            }),
        ])

        expect(groups[0]).toMatchObject({
            totalPlanned: 0.3,
            totalSpent: 0.15,
            totalRemaining: 0.15,
        })
    })

    it('falls back to budget section metadata when persisted sections are unavailable', () => {
        const budget = createBudget({
            budgetSectionId: 'missing-section',
            budgetSection: {
                id: 'missing-section',
                name: 'Saved metadata',
                month: '2026-06',
            },
            category: {
                ...createBudget().category,
                section: {
                    id: 'category-section',
                    name: 'Original category section',
                    color: 'warning',
                },
            },
        })

        expect(groupBudgetsBySection([budget])).toMatchObject([
            { sectionId: 'missing-section', sectionName: 'Saved metadata', budgets: [budget] },
        ])
    })
})
