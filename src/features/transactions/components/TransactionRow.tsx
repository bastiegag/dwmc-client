import { ChevronRight } from 'lucide-react'

import type { TransactionType } from '@/features/transactions/types/transaction.types'
import {
    formatTransactionDate,
    getTransactionDateKey,
} from '@/features/transactions/utils/transaction-date'

import { formatCurrency } from '@/lib/format-currency'
import { cn } from '@/lib/utils'
import { isValidDateOnly } from '@/shared/date'

import { TransactionIconBadge } from './TransactionIconBadge'

type Props = {
    type: TransactionType
    amount: number
    date: string
    description?: string | null
    secondaryText?: string
    categoryIcon?: string | null
    sectionColor?: string | null
    showDate?: boolean
    badgeSize?: 'sm' | 'md'
    onSelect?: () => void
}

export const TransactionRow = ({
    type,
    amount,
    date,
    description,
    secondaryText,
    categoryIcon,
    sectionColor,
    showDate = true,
    badgeSize = 'md',
    onSelect,
}: Props) => {
    const dateKey = getTransactionDateKey(date)
    const dateTime = isValidDateOnly(dateKey) ? dateKey : undefined
    const hasDescription = Boolean(description?.trim())
    const formattedAmount = formatCurrency(amount)
    const amountLabel =
        type === 'INCOME'
            ? `+${formattedAmount}`
            : type === 'TRANSFER'
              ? `(${formattedAmount})`
              : formattedAmount
    const amountClassName =
        type === 'INCOME'
            ? 'text-success'
            : type === 'TRANSFER'
              ? 'text-muted-foreground'
              : 'text-foreground'

    const content = (
        <span className="flex min-w-0 flex-1 items-center gap-3">
            <TransactionIconBadge
                type={type}
                categoryIcon={categoryIcon}
                sectionColor={sectionColor}
                size={badgeSize}
            />
            <span className="flex min-w-0 flex-1 items-center justify-between gap-2">
                <span className="min-w-0 flex-1">
                    {hasDescription ? (
                        <span className="block break-words text-sm font-medium leading-snug">
                            {description}
                        </span>
                    ) : null}
                    <span className="block break-words text-xs text-muted-foreground">
                        <span className="font-semibold tracking-wide">{type}</span>
                        {secondaryText ? (
                            <>
                                <span aria-hidden="true"> · </span>
                                <span>{secondaryText}</span>
                            </>
                        ) : null}
                    </span>
                </span>
                <span className="min-w-0 max-w-[42%] shrink-0 text-right">
                    <span
                        className={cn(
                            'block break-all text-sm font-semibold leading-snug tabular-nums',
                            amountClassName,
                        )}
                    >
                        {amountLabel}
                    </span>
                    {showDate ? (
                        <time dateTime={dateTime} className="text-xs text-muted-foreground">
                            {formatTransactionDate(date)}
                        </time>
                    ) : null}
                </span>
            </span>
        </span>
    )

    return onSelect ? (
        <button
            type="button"
            className="flex min-h-12 w-full min-w-0 items-center gap-3 rounded-md px-2 py-2 text-left transition-colors hover:bg-accent/70 active:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-card motion-reduce:transition-none"
            onClick={onSelect}
        >
            {content}
            <ChevronRight className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
        </button>
    ) : (
        content
    )
}
