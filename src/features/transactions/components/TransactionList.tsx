import { useId, useMemo } from 'react'

import { Card } from '@/components/ui'

import type { Transaction } from '@/features/transactions/types/transaction.types'
import {
    formatTransactionDate,
    getTransactionDateKey,
} from '@/features/transactions/utils/transaction-date'

import { TransactionItem } from './TransactionItem'

type TransactionListProps = {
    transactions: Transaction[]
    onEdit: (t: Transaction) => void
    sectionColorsById?: Readonly<Record<string, string>>
}

export const TransactionList = ({
    transactions,
    onEdit,
    sectionColorsById = {},
}: TransactionListProps) => {
    const listId = useId()
    const groups = useMemo(() => {
        const byDate = new Map<string, Transaction[]>()

        for (const transaction of transactions) {
            const dateKey = getTransactionDateKey(transaction.date)
            const group = byDate.get(dateKey)
            if (group) {
                group.push(transaction)
            } else {
                byDate.set(dateKey, [transaction])
            }
        }

        return [...byDate.entries()].map(([dateKey, items]) => ({
            dateKey,
            label: formatTransactionDate(dateKey, 'EEEE, MMMM d, yyyy'),
            items,
        }))
    }, [transactions])

    return (
        <Card>
            <ul aria-label="Transactions" className="space-y-6">
                {groups.map((group, index) => {
                    const headingId = `${listId}-date-${index}`

                    return (
                        <li key={group.dateKey}>
                            <section aria-labelledby={headingId} className="space-y-2">
                                <h2
                                    id={headingId}
                                    className="text-sm font-semibold text-foreground"
                                >
                                    {group.label}
                                </h2>
                                <ul
                                    aria-label={`Transactions on ${group.label}`}
                                    className="space-y-2"
                                >
                                    {group.items.map((transaction) => (
                                        <li key={transaction.id}>
                                            <TransactionItem
                                                transaction={transaction}
                                                onEdit={onEdit}
                                                sectionColor={
                                                    transaction.category
                                                        ? sectionColorsById[
                                                              transaction.category.sectionId
                                                          ]
                                                        : undefined
                                                }
                                                showDate={false}
                                            />
                                        </li>
                                    ))}
                                </ul>
                            </section>
                        </li>
                    )
                })}
            </ul>
        </Card>
    )
}

export default TransactionList
