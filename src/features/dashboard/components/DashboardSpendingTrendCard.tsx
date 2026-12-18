import { useId, useMemo } from 'react'

import {
    Area,
    CartesianGrid,
    ComposedChart,
    Line,
    ReferenceDot,
    ResponsiveContainer,
    Tooltip,
    XAxis,
    YAxis,
} from 'recharts'

import { QueryState } from '@/components/feedback'
import { Alert, Card } from '@/components/ui'

import type { TransactionOverview } from '@/features/transactions'

import { formatCurrency } from '@/lib/format-currency'
import { formatLocalDate, parseDateOnly } from '@/shared/date'
import { formatMonthLabel } from '@/shared/month'

import { createSpendingTrendSeries } from '../utils/calculate-spending-trend'

type Props = {
    month: string
    today?: string
    currentOverview?: TransactionOverview
    historicalOverviews: (TransactionOverview | undefined)[]
    isCurrentLoading?: boolean
    isCurrentError?: boolean
    isCurrentFetching?: boolean
    currentErrorMessage?: string | null
    isHistoricalLoading?: boolean
    isHistoricalError?: boolean
    historicalErrorMessage?: string | null
    onRetryCurrent?: () => void
    onRetryHistorical?: () => void
}

const formatDayLabel = (date: string): string =>
    new Intl.DateTimeFormat('en-CA', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
    }).format(parseDateOnly(date))

export const DashboardSpendingTrendCard = ({
    month,
    today = formatLocalDate(),
    currentOverview,
    historicalOverviews,
    isCurrentLoading = false,
    isCurrentError = false,
    isCurrentFetching = false,
    currentErrorMessage,
    isHistoricalLoading = false,
    isHistoricalError = false,
    historicalErrorMessage,
    onRetryCurrent,
    onRetryHistorical,
}: Props) => {
    const id = useId()
    const titleId = `${id}-title`
    const descriptionId = `${id}-description`
    const historicalData =
        historicalOverviews.length === 3 &&
        historicalOverviews.every(
            (overview): overview is TransactionOverview =>
                overview !== undefined &&
                typeof overview.month === 'string' &&
                Array.isArray(overview.dailyCashFlow),
        )
            ? (historicalOverviews as [
                  TransactionOverview,
                  TransactionOverview,
                  TransactionOverview,
              ])
            : null
    const series = useMemo(
        () =>
            currentOverview
                ? createSpendingTrendSeries(month, currentOverview, historicalData, today)
                : [],
        [currentOverview, historicalData, month, today],
    )
    const latestPoint = [...series].reverse().find((point) => point.current !== null)
    const latestCurrent = latestPoint?.current ?? null
    const hasHistoricalAverage = series.some((point) => point.average !== null)
    const historicalUnavailable =
        !isHistoricalLoading && !hasHistoricalAverage && historicalData !== null

    return (
        <Card className="min-w-0" role="region" aria-labelledby={titleId}>
            <h2 id={titleId} className="sr-only">
                Spending trend
            </h2>
            <div className="space-y-4">
                <div>
                    <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                        Spent this month
                    </p>
                    <p className="mt-1 text-2xl font-semibold tabular-nums">
                        {latestCurrent === null ? '—' : formatCurrency(latestCurrent)}
                    </p>
                    <p className="text-xs text-muted-foreground">Through today</p>
                </div>

                {isCurrentError && currentOverview ? (
                    <Alert
                        variant="warning"
                        title="Spending data may be out of date"
                        description={currentErrorMessage || 'Please try refreshing this month.'}
                        action={{
                            label: 'Retry spending',
                            disabled: isCurrentFetching,
                            onClick: onRetryCurrent ?? (() => {}),
                        }}
                    />
                ) : null}

                <QueryState
                    isLoading={isCurrentLoading && !currentOverview}
                    isError={isCurrentError && !currentOverview}
                    loadingLabel="Loading spending trend"
                    errorTitle="Could not load spending trend"
                    errorMessage={currentErrorMessage}
                    fallbackErrorMessage="Please refresh and try again."
                    onRetry={onRetryCurrent}
                    retryLabel="Retry spending"
                />

                {currentOverview ? (
                    <figure className="m-0 min-w-0">
                        <div
                            role="group"
                            aria-labelledby={descriptionId}
                            className="h-52 min-w-0 w-full overflow-hidden"
                        >
                            <span id={descriptionId} className="sr-only">
                                Cumulative expenses for {formatMonthLabel(month)}. This month shows
                                actual spending through today. The dashed comparison, when
                                available, is the average cumulative spending from the previous
                                three completed calendar months.
                            </span>
                            <ResponsiveContainer width="100%" height="100%" minWidth={0}>
                                <ComposedChart
                                    data={series}
                                    accessibilityLayer
                                    margin={{ top: 8, right: 8, left: -12, bottom: 0 }}
                                >
                                    <defs>
                                        <linearGradient
                                            id={`${id}-fill`}
                                            x1="0"
                                            y1="0"
                                            x2="0"
                                            y2="1"
                                        >
                                            <stop
                                                offset="0%"
                                                stopColor="var(--color-destructive)"
                                                stopOpacity={0.2}
                                            />
                                            <stop
                                                offset="100%"
                                                stopColor="var(--color-destructive)"
                                                stopOpacity={0}
                                            />
                                        </linearGradient>
                                    </defs>
                                    <CartesianGrid
                                        vertical={false}
                                        stroke="var(--color-border)"
                                        strokeDasharray="3 3"
                                    />
                                    <XAxis
                                        dataKey="day"
                                        axisLine={false}
                                        tickLine={false}
                                        tick={{
                                            fill: 'var(--color-muted-foreground)',
                                            fontSize: 11,
                                        }}
                                        tickFormatter={(value: number) => String(value)}
                                        tickMargin={8}
                                        interval="preserveStartEnd"
                                        minTickGap={16}
                                    />
                                    <YAxis
                                        axisLine={false}
                                        tickLine={false}
                                        tick={{
                                            fill: 'var(--color-muted-foreground)',
                                            fontSize: 11,
                                        }}
                                        tickFormatter={(value: number) =>
                                            new Intl.NumberFormat('en-CA', {
                                                notation: 'compact',
                                                maximumFractionDigits: 1,
                                            }).format(value)
                                        }
                                        width={48}
                                        domain={[0, 'auto']}
                                    />
                                    <Tooltip
                                        cursor={{
                                            fill: 'var(--color-muted)',
                                            fillOpacity: 0.5,
                                        }}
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
                                        labelFormatter={(day) =>
                                            formatDayLabel(
                                                `${month}-${String(Number(day)).padStart(2, '0')}`,
                                            )
                                        }
                                        formatter={(value, name) => [
                                            value === null || value === undefined
                                                ? 'Unavailable'
                                                : formatCurrency(Number(value)),
                                            name === 'current' ? 'This month' : '3-month average',
                                        ]}
                                    />
                                    <Area
                                        type="monotone"
                                        dataKey="current"
                                        name="current"
                                        stroke="var(--color-destructive)"
                                        strokeWidth={2}
                                        fill={`url(#${id}-fill)`}
                                        connectNulls={false}
                                        dot={false}
                                        activeDot={{ r: 4 }}
                                    />
                                    {hasHistoricalAverage ? (
                                        <Line
                                            type="monotone"
                                            dataKey="average"
                                            name="average"
                                            stroke="var(--color-muted-foreground)"
                                            strokeWidth={2}
                                            strokeDasharray="5 4"
                                            connectNulls={false}
                                            dot={false}
                                            activeDot={{ r: 4 }}
                                        />
                                    ) : null}
                                    {latestCurrent !== null ? (
                                        <ReferenceDot
                                            x={latestPoint?.day}
                                            y={latestCurrent}
                                            r={4}
                                            fill="var(--color-destructive)"
                                            stroke="var(--color-card)"
                                            strokeWidth={2}
                                        />
                                    ) : null}
                                </ComposedChart>
                            </ResponsiveContainer>
                        </div>
                        <div
                            role="group"
                            aria-label="Chart legend"
                            className="mt-3 flex flex-wrap gap-x-4 gap-y-2 text-xs"
                        >
                            <span className="inline-flex items-center gap-2">
                                <span className="h-0.5 w-4 bg-destructive" aria-hidden="true" />
                                This month
                            </span>
                            {hasHistoricalAverage ? (
                                <span className="inline-flex items-center gap-2">
                                    <span
                                        className="h-0.5 w-4 border-t-2 border-dashed border-muted-foreground"
                                        aria-hidden="true"
                                    />
                                    3-month average
                                </span>
                            ) : null}
                        </div>
                        <div className="sr-only overflow-hidden">
                            <table>
                                <caption>Cumulative spending by day</caption>
                                <thead>
                                    <tr>
                                        <th scope="col">Date</th>
                                        <th scope="col">This month</th>
                                        <th scope="col">3-month average</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {series.map((point) => (
                                        <tr key={point.date}>
                                            <th scope="row">
                                                <time dateTime={point.date}>
                                                    {formatDayLabel(point.date)}
                                                </time>
                                            </th>
                                            <td>
                                                {point.current === null
                                                    ? 'Unavailable'
                                                    : formatCurrency(point.current)}
                                            </td>
                                            <td>
                                                {point.average === null
                                                    ? 'Unavailable'
                                                    : formatCurrency(point.average)}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </figure>
                ) : null}

                {isHistoricalLoading ? (
                    <p className="text-xs text-muted-foreground">Loading 3-month average…</p>
                ) : null}
                {isHistoricalError ? (
                    <Alert
                        variant="warning"
                        title="3-month average unavailable"
                        description={
                            historicalErrorMessage ||
                            'Historical spending could not be loaded for comparison.'
                        }
                        action={{
                            label: 'Retry comparison',
                            onClick: onRetryHistorical ?? (() => {}),
                        }}
                    />
                ) : null}
                {historicalUnavailable && !isHistoricalError ? (
                    <p className="text-xs text-muted-foreground">
                        No historical spending available for comparison.
                    </p>
                ) : null}
            </div>
        </Card>
    )
}

export default DashboardSpendingTrendCard
