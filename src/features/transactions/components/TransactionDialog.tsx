import { type ReactNode, useState } from 'react'

import { QueryState } from '@/components/feedback'
import { ConfirmDialog, DrawerBody, FormDrawer } from '@/components/ui'

import type { Account } from '@/features/accounts/types'
import type { SectionWithCategories } from '@/features/categories'
import type { TransactionFormValues } from '@/features/transactions/schemas/transaction.schema'

import TransactionForm, { type TransactionOptionAvailability } from './TransactionForm'

type TransactionDialogProps = {
    open: boolean
    mode: 'create' | 'edit'
    accounts: Account[]
    sections: SectionWithCategories[]
    optionsAvailable?: TransactionOptionAvailability
    initialValues?: TransactionFormValues | null
    isPending?: boolean
    isDeletePending?: boolean
    errorMessage?: string | null
    detailsLoading?: boolean
    detailsError?: string | null
    onRetryDetails?: () => void
    optionsState?: ReactNode
    onOpenChange: (open: boolean) => void
    onSubmit: (values: TransactionFormValues) => Promise<void> | void
    onDelete?: () => Promise<void> | void
}

export const TransactionDialog = ({
    open,
    mode,
    accounts,
    sections,
    optionsAvailable,
    initialValues,
    isPending = false,
    isDeletePending = false,
    errorMessage,
    detailsLoading = false,
    detailsError,
    onRetryDetails,
    optionsState,
    onOpenChange,
    onSubmit,
    onDelete,
}: TransactionDialogProps) => {
    const title = mode === 'create' ? 'New Transaction' : 'Edit transaction'
    const [isDeleteConfirmOpen, setDeleteConfirmOpen] = useState(false)
    const handleOpenChange = (nextOpen: boolean) => {
        if (!nextOpen && (isPending || isDeletePending)) return
        onOpenChange(nextOpen)
    }
    const handleDelete = async () => {
        if (!onDelete) return
        await onDelete()
        onOpenChange(false)
    }

    return (
        <>
            <FormDrawer
                open={open}
                onOpenChange={handleOpenChange}
                preventClose={isPending || isDeletePending}
                title={title}
                description="Enter the transaction details and submit the form."
                closeLabel="Close transaction dialog"
                className="lg:max-w-lg"
            >
                {mode === 'edit' && (detailsLoading || detailsError) ? (
                    <DrawerBody className="flex items-center justify-center py-4">
                        <QueryState
                            isLoading={detailsLoading}
                            isError={Boolean(detailsError)}
                            loadingLabel="Loading transaction details"
                            errorTitle="Could not load transaction"
                            errorMessage={detailsError ?? ''}
                            fallbackErrorMessage="Please retry to load the transaction details."
                            onRetry={onRetryDetails}
                        />
                    </DrawerBody>
                ) : (
                    <TransactionForm
                        mode={mode}
                        accounts={accounts}
                        sections={sections}
                        optionsAvailable={optionsAvailable}
                        initialValues={initialValues ?? undefined}
                        isPending={isPending}
                        isDeletePending={isDeletePending}
                        errorMessage={errorMessage}
                        optionsState={optionsState}
                        onDelete={
                            mode === 'edit' && onDelete
                                ? () => setDeleteConfirmOpen(true)
                                : undefined
                        }
                        onSubmit={onSubmit}
                    />
                )}
            </FormDrawer>
            <ConfirmDialog
                open={isDeleteConfirmOpen}
                onOpenChange={setDeleteConfirmOpen}
                title="Delete transaction?"
                description="This transaction will be permanently deleted and the affected account balances will be updated. This action cannot be undone."
                confirmLabel="Delete transaction"
                pendingLabel="Deleting..."
                errorFallback="Unable to delete transaction. Please try again."
                variant="destructive"
                onConfirm={handleDelete}
            />
        </>
    )
}

export default TransactionDialog
