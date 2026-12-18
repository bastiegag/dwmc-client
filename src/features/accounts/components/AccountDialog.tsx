import { useMemo, useState } from 'react'

import { ConfirmDialog, FormDrawer } from '@/components/ui'

import { useAccount } from '@/features/accounts/hooks'
import type {
    AccountFormSubmission,
    AccountFormValues,
} from '@/features/accounts/schemas/account.schema'
import type { Account } from '@/features/accounts/types/account.types'

import { getErrorMessage } from '@/shared/errors'
import { toMoneyCents } from '@/shared/money'

import { AccountForm } from './AccountForm'

type AccountDialogProps = {
    open: boolean
    mode: 'create' | 'edit'
    account?: Account | null
    initialValues?: AccountFormValues
    isPending?: boolean
    isDeletePending?: boolean
    errorMessage?: string | null
    onOpenChange: (open: boolean) => void
    onSubmit: (values: AccountFormSubmission) => Promise<void> | void
    onDelete?: () => Promise<void> | void
}

export const AccountDialog = ({
    open,
    mode,
    account = null,
    initialValues,
    isPending,
    isDeletePending = false,
    errorMessage,
    onOpenChange,
    onSubmit,
    onDelete,
}: AccountDialogProps) => {
    const title = mode === 'create' ? 'Create account' : 'Edit account'
    const [isDeleteConfirmOpen, setDeleteConfirmOpen] = useState(false)
    const accountQuery = useAccount(account?.id, open && mode === 'edit')
    const hasLatestAccount = Boolean(account?.id && accountQuery.data?.id === account.id)
    const latestAccount = hasLatestAccount ? accountQuery.data : account
    const isSystemAccount =
        account?.isSystem === true || (hasLatestAccount && accountQuery.data?.isSystem === true)
    const canDelete = mode === 'edit' && Boolean(onDelete) && !isSystemAccount
    const formInitialValues = useMemo(() => {
        if (mode === 'edit' && latestAccount) {
            return {
                name: latestAccount.name,
                currentBalance: latestAccount.currentBalance,
                goal: latestAccount.goal,
                color: latestAccount.color,
                icon: latestAccount.icon,
            }
        }
        return initialValues
    }, [initialValues, latestAccount, mode])
    const isAnyActionPending = Boolean(isPending || isDeletePending)
    const isCheckingLatestBalance =
        canDelete && !accountQuery.isError && (!hasLatestAccount || accountQuery.isFetching)
    const isBalanceNonZero =
        hasLatestAccount && !isCheckingLatestBalance
            ? toMoneyCents(accountQuery.data?.currentBalance ?? 0) !== 0n
            : false
    const deleteDisabledReason = !canDelete
        ? undefined
        : accountQuery.isError
          ? getErrorMessage(accountQuery.error, 'Unable to verify the latest account balance.')
          : isCheckingLatestBalance
            ? 'Checking the latest saved balance...'
            : isBalanceNonZero
              ? 'The account balance must be zero before deleting this account.'
              : null

    const handleOpenChange = (nextOpen: boolean) => {
        if (!nextOpen && isAnyActionPending) return
        onOpenChange(nextOpen)
    }

    const handleDelete = async () => {
        if (!canDelete || !onDelete) return
        await onDelete()
        onOpenChange(false)
    }

    return (
        <>
            <FormDrawer
                open={open}
                onOpenChange={handleOpenChange}
                preventClose={isAnyActionPending}
                title={title}
                description="Enter the account details and submit the form."
                closeLabel="Close account dialog"
                className="lg:max-w-md"
            >
                <AccountForm
                    key={open ? (mode === 'edit' ? (account?.id ?? 'edit') : 'create') : 'closed'}
                    initialValues={formInitialValues}
                    submitLabel={mode === 'create' ? 'Create account' : 'Save changes'}
                    isSystem={isSystemAccount}
                    isPending={Boolean(isPending)}
                    isDeletePending={isDeletePending}
                    deleteDisabledReason={deleteDisabledReason}
                    onRetryDeleteCheck={
                        canDelete && accountQuery.isError
                            ? () => void accountQuery.refetch()
                            : undefined
                    }
                    errorMessage={errorMessage}
                    onDelete={canDelete ? () => setDeleteConfirmOpen(true) : undefined}
                    onSubmit={onSubmit}
                />
            </FormDrawer>
            <ConfirmDialog
                open={isDeleteConfirmOpen && canDelete}
                onOpenChange={setDeleteConfirmOpen}
                title="Delete account?"
                description="This account will be permanently deleted. Its transactions will remain in your history. This action cannot be undone."
                confirmLabel="Delete account"
                pendingLabel="Deleting..."
                errorFallback="Unable to delete account. Please try again."
                variant="destructive"
                onConfirm={handleDelete}
            />
        </>
    )
}

export default AccountDialog
