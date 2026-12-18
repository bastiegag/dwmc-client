import { AppLink, Card } from '@/components/ui'

import type { SummaryRecentTransaction } from '@/features/dashboard/types/summary.types'
import { getTransactionDescription, TransactionRow } from '@/features/transactions'

type Props = {
    transactions: SummaryRecentTransaction[]
    month: string
    isDataAvailable?: boolean
    isLoading?: boolean
    isError?: boolean
    sectionColorsById?: Readonly<Record<string, string>>
    onEdit: (transactionId: string) => void
}

const getSecondaryText = (transaction: SummaryRecentTransaction): string | undefined => {
    if (transaction.type === 'TRANSFER') return undefined

    const category =
        transaction.category?.name ??
        (transaction.categoryId ? 'Category unavailable' : 'Uncategorized')
    return transaction.account?.name ? `${category} · ${transaction.account.name}` : category
}

type RecentTransactionItemProps = {
    transaction: SummaryRecentTransaction
    sectionColorsById: Readonly<Record<string, string>>
    onEdit: (transactionId: string) => void
}

const RecentTransactionItem = function RecentTransactionItem({
    transaction,
    sectionColorsById,
    onEdit,
}: RecentTransactionItemProps) {
    const description = getTransactionDescription(transaction.merchant, transaction.note)

    return (
        <li>
            <TransactionRow
                type={transaction.type}
                amount={transaction.amount}
                date={transaction.date}
                description={description}
                secondaryText={getSecondaryText(transaction)}
                categoryIcon={transaction.category?.icon}
                sectionColor={
                    transaction.category
                        ? sectionColorsById[transaction.category.sectionId]
                        : undefined
                }
                badgeSize="sm"
                onSelect={() => onEdit(transaction.id)}
            />
        </li>
    )
}

export const RecentTransactionsCard = ({
    transactions,
    month,
    isDataAvailable = true,
    isLoading = false,
    isError = false,
    sectionColorsById = {},
    onEdit,
}: Props) => {
    return (
        <Card title="Recent transactions">
            {!isDataAvailable && isLoading ? (
                <p role="status" className="text-sm text-muted-foreground">
                    Loading recent transactions.
                </p>
            ) : null}
            {!isDataAvailable && isError ? (
                <p role="status" className="text-sm text-muted-foreground">
                    Recent transactions are unavailable until monthly activity loads.
                </p>
            ) : null}
            {!isDataAvailable && !isLoading && !isError ? (
                <p role="status" className="text-sm text-muted-foreground">
                    Recent transactions are unavailable.
                </p>
            ) : null}
            {isDataAvailable && transactions.length === 0 ? (
                <div className="text-sm text-muted-foreground">No recent transactions.</div>
            ) : null}
            {isDataAvailable && transactions.length > 0 ? (
                <ul aria-label="Recent transactions" className="space-y-3">
                    {transactions.map((transaction) => (
                        <RecentTransactionItem
                            key={transaction.id}
                            transaction={transaction}
                            sectionColorsById={sectionColorsById}
                            onEdit={onEdit}
                        />
                    ))}
                </ul>
            ) : null}

            <div className="mt-5 text-right">
                <AppLink to={`/transactions/list?month=${month}`} className="text-sm">
                    View all transactions
                </AppLink>
            </div>
        </Card>
    )
}

export default RecentTransactionsCard
