import { useId } from 'react'

import { format } from 'date-fns'
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'

import { Card } from '@/components/ui'

import type { TransactionOverviewDailyCashFlow } from '@/features/transactions/types/transaction.types'

import { formatCurrency } from '@/lib/format-currency'
import { parseDateOnly } from '@/shared/date'

type Props = {
    dailyCashFlow: TransactionOverviewDailyCashFlow[]
}

const formatDateLabel = (date: string) => format(parseDateOnly(date), 'MMM d, yyyy')

export const TransactionCashFlowChart = ({ dailyCashFlow }: Props) => {
    const id = useId()
    const numberFormatter = new Intl.NumberFormat('en-CA', {
        notation: 'compact',
        maximumFractionDigits: 1,
    })

    return (
        <Card
            title="Daily cash flow"
            description="Income and expenses by calendar day. Transfers are not included."
        >
            <figure className="m-0 min-w-0">
                <div
                    role="group"
                    aria-label="Chart legend"
                    className="mb-3 flex flex-wrap gap-x-5 gap-y-2 text-sm"
                >
                    <span className="inline-flex items-center gap-2">
                        <span className="size-3 rounded-sm bg-success" aria-hidden="true" />
                        Income
                    </span>
                    <span className="inline-flex items-center gap-2">
                        <span className="size-3 rounded-sm bg-destructive" aria-hidden="true" />
                        Expenses
                    </span>
                </div>
                <div
                    role="group"
                    aria-labelledby={`${id}-title`}
                    aria-describedby={`${id}-description`}
                    className="h-64 min-w-0 w-full"
                >
                    <span id={`${id}-title`} className="sr-only">
                        Daily income and expenses
                    </span>
                    <ResponsiveContainer width="100%" height="100%" minWidth={0}>
                        <BarChart
                            data={dailyCashFlow}
                            accessibilityLayer
                            margin={{ top: 8, right: 8, left: -16, bottom: 0 }}
                        >
                            <CartesianGrid
                                vertical={false}
                                stroke="var(--color-border)"
                                strokeDasharray="3 3"
                            />
                            <XAxis
                                dataKey="date"
                                axisLine={false}
                                tickLine={false}
                                tick={{ fill: 'var(--color-muted-foreground)', fontSize: 11 }}
                                tickFormatter={(date: string) => date.slice(-2).replace(/^0/, '')}
                                tickMargin={8}
                                interval="preserveStartEnd"
                                minTickGap={16}
                            />
                            <YAxis
                                axisLine={false}
                                tickLine={false}
                                tick={{ fill: 'var(--color-muted-foreground)', fontSize: 11 }}
                                tickFormatter={(value: number) => numberFormatter.format(value)}
                                width={52}
                            />
                            <Tooltip
                                cursor={{ fill: 'var(--color-muted)', fillOpacity: 0.5 }}
                                contentStyle={{
                                    backgroundColor: 'var(--color-popover)',
                                    border: '1px solid var(--color-border)',
                                    borderRadius: 'var(--radius-md)',
                                    color: 'var(--color-popover-foreground)',
                                    fontSize: 12,
                                }}
                                labelStyle={{
                                    color: 'var(--color-foreground)',
                                    fontWeight: 600,
                                }}
                                labelFormatter={(date) => formatDateLabel(String(date))}
                                formatter={(value, name) => [
                                    formatCurrency(Number(value ?? 0)),
                                    String(name ?? ''),
                                ]}
                            />
                            <Bar
                                dataKey="incomeTotal"
                                name="Income"
                                fill="var(--color-success)"
                                maxBarSize={24}
                                radius={[3, 3, 0, 0]}
                            />
                            <Bar
                                dataKey="expenseTotal"
                                name="Expenses"
                                fill="var(--color-destructive)"
                                maxBarSize={24}
                                radius={[3, 3, 0, 0]}
                            />
                        </BarChart>
                    </ResponsiveContainer>
                </div>
                <figcaption id={`${id}-description`} className="sr-only">
                    Grouped daily bars show the backend-reported income and expense amounts for
                    every day of the selected month. The table below provides the exact values.
                </figcaption>
                <table className="sr-only">
                    <caption>Daily income and expenses</caption>
                    <thead>
                        <tr>
                            <th scope="col">Date</th>
                            <th scope="col">Income</th>
                            <th scope="col">Expenses</th>
                        </tr>
                    </thead>
                    <tbody>
                        {dailyCashFlow.map((day) => (
                            <tr key={day.date}>
                                <th scope="row">
                                    <time dateTime={day.date}>{formatDateLabel(day.date)}</time>
                                </th>
                                <td>{formatCurrency(day.incomeTotal)}</td>
                                <td>{formatCurrency(day.expenseTotal)}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </figure>
        </Card>
    )
}
