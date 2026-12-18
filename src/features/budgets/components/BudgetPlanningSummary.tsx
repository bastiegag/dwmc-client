import { useState } from 'react'

import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts'

import {
    Accordion,
    AccordionHeader,
    AccordionItem,
    AccordionPanel,
    AccordionTrigger,
    Card,
} from '@/components/ui'

import type { BudgetSectionGroup } from '@/features/budgets/utils/group-budgets-by-section'

import { formatCurrency } from '@/lib/format-currency'
import { fromMoneyCents, toMoneyCents } from '@/shared/money'

import { getBudgetSectionColorMap } from './budget-planning-summary-colors'

type BudgetPlanningSummaryProps = {
    sections: BudgetSectionGroup[]
}

const NEUTRAL_SECTION_COLOR = 'var(--muted-foreground)'

const percentageFormatter = new Intl.NumberFormat('en-CA', {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
})

export const BudgetPlanningSummary = ({ sections }: BudgetPlanningSummaryProps) => {
    const [openItems, setOpenItems] = useState<string[]>([])
    const totalPlannedCents = sections.reduce(
        (total, section) => total + toMoneyCents(section.totalPlanned),
        0n,
    )
    const totalPlanned = fromMoneyCents(totalPlannedCents)
    const chartSections = sections.filter((section) => section.totalPlanned > 0)
    const colorsBySectionId = getBudgetSectionColorMap(sections)
    const isExpanded = openItems.includes('distribution')
    const distributionSummary =
        totalPlannedCents === 0n
            ? 'No planned spending to distribute by section.'
            : `Planned spending distribution: ${chartSections
                  .map((section) => {
                      const sectionCents = toMoneyCents(section.totalPlanned)
                      const tenthsPercent =
                          (sectionCents * 1000n + totalPlannedCents / 2n) / totalPlannedCents
                      return `${section.sectionName}, ${formatCurrency(section.totalPlanned)}, ${percentageFormatter.format(Number(tenthsPercent) / 10)} percent`
                  })
                  .join('; ')}.`

    const renderChart = (expanded: boolean) => (
        <div
            className={expanded ? 'size-28 shrink-0' : 'size-16 shrink-0'}
            role="img"
            aria-label={distributionSummary}
        >
            {totalPlannedCents === 0n ? (
                <div className="grid size-full place-items-center rounded-full border-[0.6rem] border-muted text-center text-[0.6rem] leading-tight text-muted-foreground">
                    No planned
                    <br />
                    spending
                </div>
            ) : (
                <ResponsiveContainer width="100%" height="100%" minWidth={0}>
                    <PieChart accessibilityLayer>
                        <Pie
                            data={chartSections}
                            dataKey="totalPlanned"
                            nameKey="sectionName"
                            innerRadius={expanded ? '58%' : '58%'}
                            outerRadius={expanded ? '88%' : '88%'}
                            paddingAngle={2}
                            stroke="none"
                            isAnimationActive={false}
                        >
                            {chartSections.map((section) => {
                                const color =
                                    colorsBySectionId.get(section.sectionId) ??
                                    NEUTRAL_SECTION_COLOR
                                return <Cell key={section.sectionId} fill={color} />
                            })}
                        </Pie>
                        <Tooltip
                            formatter={(value) =>
                                typeof value === 'number'
                                    ? formatCurrency(value)
                                    : String(value ?? '')
                            }
                        />
                    </PieChart>
                </ResponsiveContainer>
            )}
        </div>
    )

    return (
        <Card className="min-w-0">
            <Accordion value={openItems} onValueChange={setOpenItems} className="min-w-0">
                <AccordionItem value="distribution" className="border-0">
                    <AccordionHeader render={<div />}>
                        <AccordionTrigger className="rounded-md py-0 hover:text-foreground">
                            <span className="flex min-w-0 flex-1 items-center gap-3">
                                {renderChart(isExpanded)}
                                <span className="min-w-0 flex-1">
                                    <span className="block text-[0.65rem] font-semibold uppercase tracking-wide text-muted-foreground">
                                        Total planned
                                    </span>
                                    <span className="block break-all text-xl font-semibold tabular-nums">
                                        {formatCurrency(totalPlanned)}
                                    </span>
                                </span>
                            </span>
                        </AccordionTrigger>
                    </AccordionHeader>
                    <AccordionPanel className="text-foreground">
                        <ul aria-label="Planned spending by section" className="space-y-2">
                            {sections.map((section) => {
                                const sectionCents = toMoneyCents(section.totalPlanned)
                                const tenthsPercent =
                                    totalPlannedCents === 0n
                                        ? null
                                        : (sectionCents * 1000n + totalPlannedCents / 2n) /
                                          totalPlannedCents
                                return (
                                    <li
                                        key={section.sectionId}
                                        className="flex min-w-0 items-center justify-between gap-3"
                                        data-section-id={section.sectionId}
                                    >
                                        <span className="flex min-w-0 items-center gap-2">
                                            <span
                                                className="size-3 shrink-0 rounded-sm"
                                                aria-hidden="true"
                                                data-testid="budget-section-color-indicator"
                                                data-color={
                                                    colorsBySectionId.get(section.sectionId) ??
                                                    NEUTRAL_SECTION_COLOR
                                                }
                                                style={{
                                                    backgroundColor:
                                                        colorsBySectionId.get(section.sectionId) ??
                                                        NEUTRAL_SECTION_COLOR,
                                                }}
                                            />
                                            <span className="break-words text-sm font-medium">
                                                {section.sectionName}
                                            </span>
                                        </span>
                                        <span className="min-w-0 shrink-0 text-right">
                                            <span className="block break-all text-sm font-medium tabular-nums">
                                                {formatCurrency(section.totalPlanned)}
                                            </span>
                                            <span className="block text-xs text-muted-foreground">
                                                {tenthsPercent === null
                                                    ? '—'
                                                    : `${percentageFormatter.format(Number(tenthsPercent) / 10)}%`}
                                            </span>
                                        </span>
                                    </li>
                                )
                            })}
                            {sections.length === 0 ? (
                                <li className="py-2 text-sm text-muted-foreground">
                                    No sections available.
                                </li>
                            ) : null}
                        </ul>
                    </AccordionPanel>
                </AccordionItem>
            </Accordion>
        </Card>
    )
}
