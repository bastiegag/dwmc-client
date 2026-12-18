import type { Transaction } from '@/features/transactions/types/transaction.types'
import { getTransactionDescription } from '@/features/transactions/utils/transaction-description'

import { TransactionRow } from './TransactionRow'

type TransactionItemProps = {
    transaction: Transaction
    onEdit: (transaction: Transaction) => void
    sectionColor?: string | null
    showDate?: boolean
}

export const TransactionItem = ({
    transaction,
    onEdit,
    sectionColor,
    showDate = true,
}: TransactionItemProps) => {
    const { type } = transaction
    const accountLabel = transaction.account?.name ?? 'Deleted account'
    const categoryLabel =
        transaction.category?.name ??
        (transaction.categoryId ? 'Category unavailable' : 'Uncategorized')
    const secondaryText =
        type === 'TRANSFER'
            ? `${transaction.fromAccount?.name ?? 'Deleted account'} → ${transaction.toAccount?.name ?? 'Deleted account'}`
            : `${categoryLabel} · ${accountLabel}`
    const description = getTransactionDescription(transaction.merchant, transaction.note)

    return (
        <TransactionRow
            type={type}
            amount={transaction.amount}
            date={transaction.date}
            description={description}
            secondaryText={secondaryText}
            categoryIcon={transaction.category?.icon}
            sectionColor={sectionColor}
            showDate={showDate}
            onSelect={() => onEdit(transaction)}
        />
    )
}

export default TransactionItem
