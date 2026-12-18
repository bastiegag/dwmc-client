import { ArrowLeftRight } from 'lucide-react'

import { FinanceIcon } from '@/components/ui'

import type { TransactionType } from '@/features/transactions/types/transaction.types'

type Props = {
    type: TransactionType
    categoryIcon?: string | null
    sectionColor?: string | null
    size?: 'sm' | 'md'
}

export const TransactionIconBadge = ({ type, categoryIcon, sectionColor, size = 'md' }: Props) => {
    const isTransfer = type === 'TRANSFER'

    return (
        <FinanceIcon
            icon={isTransfer ? undefined : categoryIcon}
            color={isTransfer ? undefined : sectionColor}
            size={size}
            aria-label={`${type.toLowerCase()} transaction`}
            fallbackIcon={isTransfer ? ArrowLeftRight : undefined}
        />
    )
}
