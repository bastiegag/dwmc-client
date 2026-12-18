import { type ReactNode, useState } from 'react'

import {
    Button,
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from '@/components/ui'

import type { Account } from '@/features/accounts/types'
import type { SectionWithCategories } from '@/features/categories/types'
import TransactionFilters from '@/features/transactions/components/TransactionFilters'
import type { TransactionFilterValues } from '@/features/transactions/types/transaction.types'
import { normalizeTransactionFilterValues } from '@/features/transactions/utils/transaction-url-state'

const EMPTY_FILTERS: TransactionFilterValues = { search: '' }

type TransactionFilterDialogProps = {
    open: boolean
    filters: TransactionFilterValues
    accounts: Account[]
    sections: SectionWithCategories[]
    optionsState?: ReactNode
    onOpenChange: (open: boolean) => void
    onApply: (filters: TransactionFilterValues) => void
}

export const TransactionFilterDialog = ({
    open,
    filters,
    accounts,
    sections,
    optionsState,
    onOpenChange,
    onApply,
}: TransactionFilterDialogProps) => (
    <Dialog open={open} onOpenChange={onOpenChange}>
        {open ? (
            <TransactionFilterDialogContent
                key={JSON.stringify(filters)}
                filters={filters}
                accounts={accounts}
                sections={sections}
                optionsState={optionsState}
                onOpenChange={onOpenChange}
                onApply={onApply}
            />
        ) : null}
    </Dialog>
)

type TransactionFilterDialogContentProps = Omit<TransactionFilterDialogProps, 'open'>

const TransactionFilterDialogContent = ({
    filters,
    accounts,
    sections,
    optionsState,
    onOpenChange,
    onApply,
}: TransactionFilterDialogContentProps) => {
    const [draftFilters, setDraftFilters] = useState(filters)

    const handleApply = () => {
        onApply(normalizeTransactionFilterValues(draftFilters))
        onOpenChange(false)
    }

    return (
        <DialogContent className="flex max-h-[calc(100dvh-2rem)] max-w-2xl flex-col gap-0 overflow-hidden p-0">
            <DialogHeader className="flex-row items-center justify-between gap-3 border-b border-border/60 px-4 py-4">
                <div className="min-w-0">
                    <DialogTitle>Filters</DialogTitle>
                    <DialogDescription className="sr-only">
                        Filter transactions by type, account, category, and search.
                    </DialogDescription>
                </div>
                <Button
                    type="button"
                    variant="link"
                    className="shrink-0 no-underline"
                    size="sm"
                    onClick={() => onOpenChange(false)}
                    aria-label="Close filters dialog"
                >
                    Close
                </Button>
            </DialogHeader>

            <div className="min-h-0 flex-1 space-y-4 overflow-y-auto overscroll-contain px-4 py-4">
                {optionsState}
                <TransactionFilters
                    accounts={accounts}
                    sections={sections}
                    values={draftFilters}
                    onChange={setDraftFilters}
                />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/60 px-4 py-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))]">
                <Button
                    type="button"
                    variant="link"
                    className="no-underline"
                    onClick={() => setDraftFilters(EMPTY_FILTERS)}
                >
                    Reset
                </Button>
                <div className="flex items-center gap-2">
                    <Button type="button" variant="outlined" onClick={() => onOpenChange(false)}>
                        Cancel
                    </Button>
                    <Button type="button" color="primary" onClick={handleApply}>
                        Apply
                    </Button>
                </div>
            </div>
        </DialogContent>
    )
}

export default TransactionFilterDialog
