import { type DayProps } from 'react-day-picker'

import { QueryState } from '@/components/feedback'
import { Alert, Calendar, Card } from '@/components/ui'

import type { TransactionOverview, TransactionOverviewDailyCashFlow } from '@/features/transactions'

import { formatCurrency } from '@/lib/format-currency'
import { cn } from '@/lib/utils'
import { formatLocalDate, parseDateOnly } from '@/shared/date'
import { formatMonthLabel } from '@/shared/month'

type DashboardCalendarCardProps = {
    month?: string
    overview?: TransactionOverview
    isLoading?: boolean
    isError?: boolean
    isFetching?: boolean
    errorMessage?: string | null
    onRetry?: () => void
    onMonthChange?: (month: string) => void
}

const currencyFormatter = new Intl.NumberFormat('en-CA', {
    currency: 'CAD',
    maximumFractionDigits: 2,
    minimumFractionDigits: 2,
    style: 'currency',
})

const formatCalendarAmount = (value: number): string => {
    const formatted = formatCurrency(value)
    const signedFormatted = value > 0 ? `+${formatted}` : formatted
    return signedFormatted.length <= 12
        ? signedFormatted
        : `${value < 0 ? '-' : value > 0 ? '+' : ''}${currencyFormatter
              .format(Math.abs(value))
              .replace(/^CA\$\s?/, '$')}`
}

const formatSignedCurrency = (value: number): string => {
    if (value > 0) return `+${formatCurrency(value)}`
    return formatCurrency(value)
}

const formatDayDescription = (
    date: Date,
    dailyCashFlow: TransactionOverviewDailyCashFlow | undefined,
    isCurrentDay: boolean,
    isFuture: boolean,
    isUnavailable: boolean,
): string => {
    const dateLabel = new Intl.DateTimeFormat('en-CA', {
        day: 'numeric',
        month: 'long',
        weekday: 'long',
        year: 'numeric',
    }).format(date)

    if (isUnavailable) return `${dateLabel}. Financial activity is unavailable.`

    const income = dailyCashFlow?.incomeTotal ?? 0
    const expenses = dailyCashFlow?.expenseTotal ?? 0
    const transfers = dailyCashFlow?.transferTotal ?? 0
    const net = dailyCashFlow?.netTotal ?? 0
    const activity = income !== 0 || expenses !== 0 || transfers !== 0
    const details = [
        `Income ${formatCurrency(income)}`,
        `expenses ${formatCurrency(expenses)}`,
        `net cash flow ${formatSignedCurrency(net)}`,
    ]

    if (transfers !== 0) details.push(`transfers ${formatCurrency(transfers)}`)
    if (!activity) details.push('No financial activity')
    if (isCurrentDay) details.push('Current day')
    if (isFuture) details.push('Future date')

    return `${dateLabel}. ${details.join('; ')}.`
}

type FinancialDayProps = DayProps & {
    dailyCashFlowByDate: ReadonlyMap<string, TransactionOverviewDailyCashFlow>
    isLoading: boolean
    isDataUnavailable: boolean
    today: string
}

const FinancialDay = ({
    day,
    modifiers,
    dailyCashFlowByDate,
    isLoading,
    isDataUnavailable,
    today,
    className,
    children: _children,
    ...props
}: FinancialDayProps) => {
    const date = day.date
    const dateKey = formatLocalDate(date)
    const dailyCashFlow = dailyCashFlowByDate.get(dateKey)
    const isCurrentDay = dateKey === today
    const isFuture = dateKey > today
    const isUnavailable = isDataUnavailable || (isLoading && dailyCashFlow === undefined)
    const hasActivity =
        dailyCashFlow !== undefined &&
        (dailyCashFlow.incomeTotal !== 0 ||
            dailyCashFlow.expenseTotal !== 0 ||
            dailyCashFlow.transferTotal !== 0)
    const amount =
        dailyCashFlow === undefined
            ? isLoading
                ? '…'
                : '—'
            : formatCalendarAmount(dailyCashFlow.netTotal)
    const descriptionId = `dashboard-calendar-description-${dateKey}`

    return (
        <td
            {...props}
            aria-label={undefined}
            className={cn(
                className,
                'h-14 min-w-0 p-0 text-center align-top',
                modifiers.outside && 'invisible',
            )}
            aria-describedby={descriptionId}
            data-date={dateKey}
            data-testid="dashboard-calendar-day"
        >
            <div
                className={cn(
                    'mx-auto flex min-h-12 w-full max-w-10 flex-col items-center justify-center rounded-md px-0.5',
                    hasActivity ? 'bg-accent/60' : 'bg-muted/30',
                    isCurrentDay && 'ring-2 ring-inset ring-primary',
                    isFuture && 'bg-muted/70 ring-1 ring-inset ring-border/50',
                    modifiers.outside && 'invisible',
                )}
            >
                <span className="text-xs font-medium leading-4">{date.getDate()}</span>
                <span
                    className={cn(
                        'max-w-full break-all text-[0.58rem] font-medium leading-3 tabular-nums',
                        isFuture
                            ? 'text-foreground'
                            : dailyCashFlow?.netTotal && dailyCashFlow.netTotal > 0
                              ? 'text-success-foreground'
                              : dailyCashFlow?.netTotal && dailyCashFlow.netTotal < 0
                                ? 'text-destructive-border'
                                : 'text-muted-foreground',
                    )}
                >
                    {amount}
                </span>
            </div>
            <span id={descriptionId} className="sr-only">
                {formatDayDescription(date, dailyCashFlow, isCurrentDay, isFuture, isUnavailable)}
            </span>
        </td>
    )
}

export const DashboardCalendarCard = ({
    month = formatLocalDate().slice(0, 7),
    overview,
    isLoading = false,
    isError = false,
    isFetching = false,
    errorMessage,
    onRetry,
    onMonthChange,
}: DashboardCalendarCardProps) => {
    const date = parseDateOnly(`${month}-01`)
    const today = formatLocalDate()
    const dailyCashFlowByDate = new Map(
        (overview?.dailyCashFlow ?? []).map((dailyCashFlow) => [
            dailyCashFlow.date.slice(0, 10),
            dailyCashFlow,
        ]),
    )
    const showCalendar = overview !== undefined || isLoading || isError
    const titleId = 'dashboard-calendar-heading'

    return (
        <Card className="min-w-0" role="region" aria-labelledby={titleId}>
            <h2 id={titleId} className="sr-only">
                Calendar for {formatMonthLabel(month)}
            </h2>
            {isError && overview ? (
                <Alert
                    variant="warning"
                    title="Calendar data may be out of date"
                    description={errorMessage || 'Please try refreshing this month.'}
                    action={{
                        label: 'Retry calendar',
                        disabled: isFetching,
                        onClick: onRetry ?? (() => {}),
                    }}
                    className="mb-4"
                />
            ) : null}

            <QueryState
                isLoading={isLoading && !overview}
                isError={isError && !overview}
                loadingLabel="Loading calendar activity"
                errorTitle="Could not load calendar activity"
                errorMessage={errorMessage}
                fallbackErrorMessage="Please refresh and try again."
                onRetry={onRetry}
                retryLabel="Retry calendar"
            />

            {showCalendar ? (
                <Calendar
                    month={date}
                    onMonthChange={(nextMonth) =>
                        onMonthChange?.(`${formatLocalDate(nextMonth).slice(0, 7)}`)
                    }
                    showOutsideDays={false}
                    className="w-full p-0"
                    classNames={{
                        month: 'relative space-y-3',
                        month_caption: 'flex h-9 items-center justify-center',
                        caption_label: 'text-sm font-semibold',
                        nav: 'absolute inset-x-0 top-0 z-10 flex h-9 items-center justify-between',
                        button_previous:
                            'inline-flex size-8 items-center justify-center rounded-md',
                        button_next: 'inline-flex size-8 items-center justify-center rounded-md',
                        weekday: 'h-7 p-0 text-center text-xs font-normal text-muted-foreground',
                        day: 'h-14 min-w-0 p-0 text-center align-top',
                    }}
                    components={{
                        Day: (props) => (
                            <FinancialDay
                                {...props}
                                dailyCashFlowByDate={dailyCashFlowByDate}
                                isLoading={isLoading && !overview}
                                isDataUnavailable={isError && !overview}
                                today={today}
                            />
                        ),
                    }}
                />
            ) : null}
        </Card>
    )
}

export default DashboardCalendarCard
