import { ChevronLeft, ChevronRight } from 'lucide-react'

import { Badge, Button } from '@/components/ui'

export type MonthNavigatorProps = {
    label: string
    subtitle?: string
    isSubtitleLoading?: boolean
    onPreviousMonth?: () => void
    onNextMonth?: () => void
    onCenterClick?: () => void
    centerActionLabel?: string
    centerActionIndicator?: {
        count: number
        accessibleLabel: string
    }
    previousMonthDisabled?: boolean
    nextMonthDisabled?: boolean
}

export const MonthNavigator = ({
    label,
    subtitle,
    isSubtitleLoading = false,
    onPreviousMonth,
    onNextMonth,
    onCenterClick,
    centerActionLabel = 'Open month options',
    centerActionIndicator,
    previousMonthDisabled = false,
    nextMonthDisabled = false,
}: MonthNavigatorProps) => {
    const activeCenterActionIndicator =
        centerActionIndicator && centerActionIndicator.count > 0 ? centerActionIndicator : undefined
    const subtitleContent = isSubtitleLoading ? (
        <span role="status">Loading…</span>
    ) : subtitle ? (
        <span role="status">{subtitle}</span>
    ) : null

    return (
        <div className="flex w-full items-center justify-between gap-2 rounded-full bg-card p-1 shadow-lg">
            <Button
                variant="link"
                className="size-10 rounded-full p-0 no-underline hover:bg-foreground/5 active:bg-foreground/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
                icon
                aria-label="Go to previous month"
                disabled={previousMonthDisabled || !onPreviousMonth}
                onClick={onPreviousMonth}
            >
                <ChevronLeft aria-hidden="true" />
            </Button>

            <div className="min-w-0 flex-1 text-center">
                {onCenterClick ? (
                    <div className="flex min-h-10 flex-col items-center justify-center">
                        <Button
                            variant="link"
                            className="h-auto max-w-full rounded-full px-2 py-1 text-foreground no-underline hover:bg-foreground/5 active:bg-foreground/10 whitespace-normal focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
                            aria-label={`${centerActionLabel}: ${label}${
                                activeCenterActionIndicator
                                    ? `, ${activeCenterActionIndicator.accessibleLabel}`
                                    : ''
                            }`}
                            onClick={onCenterClick}
                        >
                            <span className="flex min-w-0 max-w-full items-center justify-center gap-1">
                                <span className="min-w-0 truncate text-sm font-medium leading-5 sm:text-base">
                                    {label}
                                </span>
                                {activeCenterActionIndicator ? (
                                    <Badge variant="secondary" aria-hidden="true">
                                        {activeCenterActionIndicator.count}
                                    </Badge>
                                ) : null}
                            </span>
                        </Button>
                        {subtitleContent ? (
                            <span
                                className="flex min-h-4 max-w-full justify-center truncate text-xs leading-4 text-muted-foreground"
                                aria-live="polite"
                            >
                                {subtitleContent}
                            </span>
                        ) : null}
                    </div>
                ) : (
                    <div className="flex min-h-10 min-w-0 flex-col justify-center">
                        <span
                            className="block max-w-full truncate text-sm font-medium leading-5 sm:text-base"
                            role="status"
                            aria-live="polite"
                        >
                            {label}
                        </span>
                        {subtitleContent ? (
                            <span
                                className="flex min-h-4 max-w-full justify-center truncate text-xs leading-4 text-muted-foreground"
                                aria-live="polite"
                            >
                                {subtitleContent}
                            </span>
                        ) : null}
                    </div>
                )}
            </div>

            <Button
                variant="link"
                className="size-10 rounded-full p-0 no-underline hover:bg-foreground/5 active:bg-foreground/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
                icon
                aria-label="Go to next month"
                disabled={nextMonthDisabled || !onNextMonth}
                onClick={onNextMonth}
            >
                <ChevronRight aria-hidden="true" />
            </Button>
        </div>
    )
}
