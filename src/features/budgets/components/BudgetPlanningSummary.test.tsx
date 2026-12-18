import userEvent from '@testing-library/user-event'
import type { ReactNode } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { axe } from 'vitest-axe'

import { groupBudgetsBySection } from '@/features/budgets/utils/group-budgets-by-section'

import { createBudget } from '@/test/fixtures/domain'
import { render, screen, waitFor } from '@/test/utils/render'

import { getBudgetSectionColorMap } from './budget-planning-summary-colors'
import { BudgetPlanningSummary } from './BudgetPlanningSummary'

vi.mock('recharts', () => {
    const Container = ({ children }: { children: ReactNode }) => <div>{children}</div>
    const Cell = ({ fill }: { fill: string }) => (
        <span data-testid="budget-chart-cell" data-color={fill} />
    )

    return {
        Cell,
        Pie: Container,
        PieChart: Container,
        ResponsiveContainer: Container,
        Tooltip: () => null,
    }
})

const createSectionBudgets = (specs: { id: string; name: string; amount: number }[]) =>
    specs.map(({ id, name, amount }) =>
        createBudget({
            id: `budget-${id}`,
            budgetSectionId: id,
            budgetSection: { id, name, month: '2026-06' },
            amount,
            spent: 0,
            remaining: amount,
            progress: 0,
            category: {
                ...createBudget().category,
                id: `category-${id}`,
                name: `${name} category`,
            },
        }),
    )

describe('BudgetPlanningSummary', () => {
    it('shows a collapsed decimal-safe total and expands to section percentages', async () => {
        const user = userEvent.setup()
        const sections = groupBudgetsBySection([
            createBudget({
                amount: 0.1,
                spent: 0,
                remaining: 0.1,
                budgetSectionId: 'budget-section-needs',
                budgetSection: {
                    id: 'budget-section-needs',
                    name: 'Needs',
                    month: '2026-06',
                },
                category: {
                    ...createBudget().category,
                    id: 'category-1',
                    section: { id: 'section-a', name: 'Needs', color: 'secondary' },
                },
            }),
            createBudget({
                id: 'budget-2',
                amount: 0.2,
                spent: 0,
                remaining: 0.2,
                budgetSectionId: 'budget-section-wants',
                budgetSection: {
                    id: 'budget-section-wants',
                    name: 'Wants',
                    month: '2026-06',
                },
                category: {
                    ...createBudget().category,
                    id: 'category-2',
                    section: { id: 'section-b', name: 'Wants', color: 'warning' },
                },
            }),
        ])
        render(
            <main>
                <BudgetPlanningSummary sections={sections} />
            </main>,
        )

        expect(screen.getByText('Total planned').parentElement).toHaveTextContent('0,30')
        const toggle = screen.getByRole('button', { name: /Total planned/ })
        expect(toggle).toHaveAttribute('aria-expanded', 'false')
        expect(
            screen.queryByRole('list', { name: 'Planned spending by section' }),
        ).not.toBeInTheDocument()
        await user.click(toggle)
        expect(toggle).toHaveAttribute('aria-expanded', 'true')
        expect(screen.getByRole('list', { name: 'Planned spending by section' })).toHaveTextContent(
            'Needs',
        )
        expect(screen.getByRole('list', { name: 'Planned spending by section' })).toHaveTextContent(
            'Wants',
        )
        expect(screen.getByText('33.3%')).toBeInTheDocument()
        expect(screen.getByText('66.7%')).toBeInTheDocument()
        toggle.focus()
        await user.keyboard('{Enter}')
        await waitFor(() => expect(toggle).toHaveAttribute('aria-expanded', 'false'))
        expect((await axe(document.body)).violations).toHaveLength(0)
    })

    it('avoids misleading percentages when the total planned amount is zero', async () => {
        const sections = groupBudgetsBySection(
            createSectionBudgets([{ id: 'zero-section', name: 'Zero section', amount: 0 }]),
        )
        render(
            <main>
                <BudgetPlanningSummary sections={sections} />
            </main>,
        )

        await userEvent.setup().click(screen.getByRole('button', { name: /Total planned/ }))
        expect(screen.getByRole('img')).toHaveAccessibleName(
            'No planned spending to distribute by section.',
        )
        expect(screen.getByText('—')).toBeInTheDocument()
        expect(screen.queryByText('0.0%')).not.toBeInTheDocument()
        expect(screen.queryByTestId('budget-chart-cell')).not.toBeInTheDocument()
        expect(screen.getByTestId('budget-section-color-indicator')).toHaveAttribute(
            'data-color',
            'var(--muted-foreground)',
        )
    })

    it('assigns deterministic tints only to sections with planned spending', () => {
        const singleSection = groupBudgetsBySection(
            createSectionBudgets([{ id: 'single', name: 'Only section', amount: 10 }]),
        )
        expect([...getBudgetSectionColorMap(singleSection)]).toEqual([['single', 'var(--primary)']])

        const sections = groupBudgetsBySection(
            createSectionBudgets([
                { id: 'first', name: 'A first', amount: 100 },
                { id: 'zero', name: 'B zero', amount: 0 },
                { id: 'third', name: 'C third', amount: 50 },
                { id: 'fourth', name: 'D fourth', amount: 25 },
            ]),
        )

        const colors = getBudgetSectionColorMap(sections)
        const colorsAgain = getBudgetSectionColorMap(sections)

        expect([...colors]).toEqual([...colorsAgain])
        expect([...colors.keys()]).toEqual(['first', 'third', 'fourth'])
        expect(colors.get('first')).toBe('var(--primary)')
        expect(colors.get('zero')).toBeUndefined()
        const tintPercents = [...colors.values()].slice(1).map((color) => {
            const percent = color.match(/var\(--primary\) (\d+)%/)?.[1]
            return Number(percent)
        })
        expect(tintPercents).toEqual([74, 48])
        expect(tintPercents[0]).toBeGreaterThan(tintPercents[1])
        expect(tintPercents[1]).toBeGreaterThanOrEqual(48)
    })

    it('uses the same section colors for positive chart segments and legend indicators', async () => {
        const sections = groupBudgetsBySection(
            createSectionBudgets([
                { id: 'section-alpha', name: 'Alpha', amount: 100 },
                { id: 'section-beta', name: 'Beta', amount: 0 },
                { id: 'section-gamma', name: 'Gamma', amount: 50 },
            ]),
        )
        render(
            <main>
                <BudgetPlanningSummary sections={sections} />
            </main>,
        )

        await userEvent.setup().click(screen.getByRole('button', { name: /Total planned/ }))
        const chartColors = screen
            .getAllByTestId('budget-chart-cell')
            .map((cell) => cell.getAttribute('data-color'))
        const legend = screen.getByRole('list', { name: 'Planned spending by section' })
        const positiveSections = sections.filter((section) => section.totalPlanned > 0)
        const legendColors = positiveSections.map((section) => {
            return (
                legend
                    .querySelector(
                        `[data-section-id="${section.sectionId}"] [data-testid="budget-section-color-indicator"]`,
                    )
                    ?.getAttribute('data-color') ?? null
            )
        })

        expect(chartColors).toEqual(legendColors)
        expect(
            legend.querySelector(
                '[data-section-id="section-beta"] [data-testid="budget-section-color-indicator"]',
            ),
        ).toHaveAttribute('data-color', 'var(--muted-foreground)')
    })
})
