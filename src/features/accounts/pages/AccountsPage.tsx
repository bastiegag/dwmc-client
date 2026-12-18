import { useCallback, useMemo, useState } from 'react'

import { QueryState } from '@/components/feedback'
import { PageHeader } from '@/components/layout'
import { Alert } from '@/components/ui'

import {
    AccountDialog,
    AccountList,
    AccountsSummary,
    EmptyAccountsState,
} from '@/features/accounts/components'
import {
    useAccounts,
    useCreateAccount,
    useDeleteAccount,
    useUpdateAccount,
} from '@/features/accounts/hooks'
import type { AccountFormSubmission } from '@/features/accounts/schemas/account.schema'
import type { Account } from '@/features/accounts/types/account.types'

import { getErrorMessage } from '@/shared/errors'
import { usePrimaryAction } from '@/shared/primary-action'

export const AccountsPage = () => {
    const accountsQuery = useAccounts()
    const createMutation = useCreateAccount()
    const updateMutation = useUpdateAccount()
    const deleteMutation = useDeleteAccount()

    const [isDialogOpen, setDialogOpen] = useState(false)
    const [activeAccount, setActiveAccount] = useState<Account | null>(null)
    const [formError, setFormError] = useState<string | null>(null)

    const openCreate = useCallback(() => {
        setActiveAccount(null)
        setFormError(null)
        setDialogOpen(true)
    }, [])

    usePrimaryAction({
        label: 'Add account',
        onClick: openCreate,
    })

    const accounts = accountsQuery.data ?? []
    const initialValues = useMemo(() => {
        if (!activeAccount) return undefined
        return {
            name: activeAccount.name,
            currentBalance: activeAccount.currentBalance,
            goal: activeAccount.goal,
            color: activeAccount.color,
            icon: activeAccount.icon,
        }
    }, [activeAccount])

    const closeDialog = () => {
        setDialogOpen(false)
        setActiveAccount(null)
        setFormError(null)
    }

    const handleSubmit = async (values: AccountFormSubmission) => {
        try {
            if (activeAccount) {
                await updateMutation.mutateAsync({ id: activeAccount.id, input: values })
            } else {
                await createMutation.mutateAsync(values)
            }
            closeDialog()
        } catch (error) {
            setFormError(getErrorMessage(error, 'Unable to save account. Please try again.'))
        }
    }

    const handleDelete = async (account: Account) => {
        if (account.isSystem) return
        await deleteMutation.mutateAsync(account.id)
    }

    const hasAccountsData = accountsQuery.data !== undefined

    return (
        <section className="space-y-6" aria-labelledby="accounts-heading">
            <PageHeader
                id="accounts-heading"
                title="Accounts"
                description="Manage accounts where your money lives"
                hideTitle
            />

            <QueryState
                isLoading={accountsQuery.isLoading}
                isError={accountsQuery.isError && !hasAccountsData}
                loadingLabel="Loading accounts"
                errorTitle="Could not load accounts"
                errorMessage={getErrorMessage(accountsQuery.error, '')}
                fallbackErrorMessage="Please refresh and try again in a moment."
                onRetry={() => void accountsQuery.refetch()}
            />

            {accountsQuery.isError && hasAccountsData ? (
                <Alert
                    variant="warning"
                    role="status"
                    title="Account list refresh failed"
                    description={
                        getErrorMessage(accountsQuery.error, '') || 'Please try again in a moment.'
                    }
                    action={{
                        label: 'Retry',
                        disabled: accountsQuery.isFetching,
                        onClick: () => void accountsQuery.refetch(),
                    }}
                    className="mb-0"
                />
            ) : null}

            {!accountsQuery.isLoading && hasAccountsData && accounts.length === 0 ? (
                <EmptyAccountsState onCreate={openCreate} />
            ) : null}

            {!accountsQuery.isLoading && hasAccountsData && accounts.length > 0 ? (
                <>
                    <AccountsSummary accounts={accounts} />
                    <AccountList
                        accounts={accounts}
                        onEdit={(a) => {
                            setActiveAccount(a)
                            setFormError(null)
                            setDialogOpen(true)
                        }}
                    />
                </>
            ) : null}

            <AccountDialog
                open={isDialogOpen}
                mode={activeAccount ? 'edit' : 'create'}
                account={activeAccount}
                initialValues={initialValues}
                isPending={createMutation.isPending || updateMutation.isPending}
                isDeletePending={deleteMutation.isPending}
                errorMessage={formError}
                onOpenChange={(open) => {
                    if (!open) closeDialog()
                }}
                onSubmit={handleSubmit}
                onDelete={
                    activeAccount && !activeAccount.isSystem
                        ? () => handleDelete(activeAccount)
                        : undefined
                }
            />
        </section>
    )
}
export default AccountsPage
