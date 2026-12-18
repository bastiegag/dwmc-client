import { Card } from '@/components/ui'

import type { TransactionOverviewCounts } from '@/features/transactions/types/transaction.types'

import { TransactionIconBadge } from './TransactionIconBadge'

type Props = {
    counts: TransactionOverviewCounts
}

const items = [
    { type: 'INCOME', label: 'Income', key: 'income' },
    { type: 'EXPENSE', label: 'Expenses', key: 'expense' },
    { type: 'TRANSFER', label: 'Transfers', key: 'transfer' },
] as const

const getCountLabel = (key: (typeof items)[number]['key'], count: number) => {
    if (key === 'transfer') return count === 1 ? 'transfer' : 'transfers'
    const typeLabel = key === 'income' ? 'income' : 'expense'
    return count === 1 ? `${typeLabel} transaction` : `${typeLabel} transactions`
}

export const TransactionActivityCounts = ({ counts }: Props) => (
    <Card title="Transaction activity">
        <ul className="grid min-w-0 grid-cols-1 gap-4 sm:grid-cols-3">
            {items.map(({ type, label, key }) => {
                const count = counts[key]

                return (
                    <li key={key} className="flex min-w-0 items-center gap-3">
                        <TransactionIconBadge type={type} size="sm" />
                        <div className="min-w-0">
                            <p className="text-sm font-medium text-foreground">{label}</p>
                            <p className="break-words text-xs font-normal tabular-nums text-muted-foreground">
                                {count} {getCountLabel(key, count)}
                            </p>
                        </div>
                    </li>
                )
            })}
        </ul>
    </Card>
)
