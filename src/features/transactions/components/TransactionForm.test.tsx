import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'

import TransactionForm from '@/features/transactions/components/TransactionForm'

import {
    createAccount,
    createCategory,
    createSectionWithCategories,
    createUncategorizedSection,
} from '@/test/fixtures/domain'
import { mockMatchMedia } from '@/test/utils/mock-match-media'
import { render, screen, waitFor, within } from '@/test/utils/render'

const defaultSections = [createUncategorizedSection()]

const chooseOption = async (
    user: ReturnType<typeof userEvent.setup>,
    label: string,
    value: string,
) => {
    const radioGroup = screen.queryByRole('radiogroup', { name: label })
    if (radioGroup) {
        await user.click(within(radioGroup).getByRole('radio', { name: value }))
        return
    }

    const mobileTrigger = screen
        .getAllByRole('button')
        .find((button) => button.getAttribute('aria-label')?.startsWith(`${label}: `))
    if (mobileTrigger) {
        await user.click(mobileTrigger)
        const mobileRadioGroup = await screen.findByRole('radiogroup', { name: label })
        await user.click(within(mobileRadioGroup).getByRole('radio', { name: value }))
        return
    }

    await user.click(screen.getByRole('combobox', { name: label }))
    await user.click(await screen.findByRole('option', { name: value }))
}

describe('TransactionForm', () => {
    it('disables account and category controls until their options are available', () => {
        render(
            <TransactionForm
                mode="create"
                accounts={[]}
                sections={[]}
                optionsAvailable={{ accounts: false, categories: false }}
                onSubmit={vi.fn()}
            />,
        )

        const accountControl =
            screen.queryByRole('combobox', { name: 'Account' }) ??
            screen.getByRole('button', { name: /^Account:/ })
        const categoryControl =
            screen.queryByRole('combobox', { name: 'Category' }) ??
            screen.getByRole('button', { name: /^Category:/ })

        expect(accountControl).toBeDisabled()
        expect(categoryControl).toBeDisabled()
    })

    it('allows editing a historical transaction with a deleted account relation', async () => {
        const user = userEvent.setup()
        const onSubmit = vi.fn()

        render(
            <TransactionForm
                mode="edit"
                accounts={[createAccount({ isSystem: true, name: 'Main account' })]}
                sections={defaultSections}
                initialValues={{
                    type: 'EXPENSE',
                    amount: 20,
                    date: '2026-06-01',
                    accountId: null,
                    fromAccountId: null,
                    toAccountId: null,
                    categoryId: null,
                    merchant: null,
                    note: null,
                }}
                onSubmit={onSubmit}
            />,
        )

        expect(screen.getByText('Deleted account')).toBeInTheDocument()
        await user.click(screen.getByRole('button', { name: 'Save' }))
        await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1))
        expect(onSubmit).toHaveBeenCalledWith(
            expect.objectContaining({ type: 'EXPENSE', accountId: null }),
        )
    })

    it.each([
        ['missing source', null, 'a1', 1],
        ['missing destination', 'a1', null, 1],
        ['both accounts missing', null, null, 2],
    ] as const)(
        'allows editing a historical transfer with %s relation',
        async (_description, fromAccountId, toAccountId, deletedAccountCount) => {
            const user = userEvent.setup()
            const onSubmit = vi.fn()

            render(
                <TransactionForm
                    mode="edit"
                    accounts={[createAccount()]}
                    sections={defaultSections}
                    initialValues={{
                        type: 'TRANSFER',
                        amount: 20,
                        date: '2026-06-01',
                        accountId: null,
                        fromAccountId,
                        toAccountId,
                        categoryId: null,
                        merchant: null,
                        note: null,
                    }}
                    onSubmit={onSubmit}
                />,
            )

            expect(screen.getAllByText('Deleted account')).toHaveLength(deletedAccountCount)
            await user.click(screen.getByRole('button', { name: 'Save' }))
            await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1))
            expect(onSubmit).toHaveBeenCalledWith(
                expect.objectContaining({ type: 'TRANSFER', fromAccountId, toAccountId }),
            )
        },
    )

    it('clears expense-only fields when changing to a transfer', async () => {
        const user = userEvent.setup()
        const onSubmit = vi.fn()
        const category = createCategory()

        render(
            <TransactionForm
                mode="edit"
                accounts={[createAccount(), createAccount({ id: 'a2', name: 'Savings' })]}
                sections={[createSectionWithCategories([category])]}
                initialValues={{
                    type: 'EXPENSE',
                    amount: 20,
                    date: '2026-06-01',
                    accountId: 'a1',
                    fromAccountId: null,
                    toAccountId: null,
                    categoryId: category.id,
                    merchant: 'Market',
                    note: null,
                }}
                onSubmit={onSubmit}
            />,
        )

        await chooseOption(user, 'Type', 'Transfer')
        await chooseOption(user, 'From account', 'Checking')
        await chooseOption(user, 'To account', 'Savings')
        await user.click(screen.getByRole('button', { name: 'Save' }))

        await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1))
        expect(onSubmit).toHaveBeenCalledWith(
            expect.objectContaining({
                type: 'TRANSFER',
                accountId: null,
                categoryId: null,
                merchant: null,
                fromAccountId: 'a1',
                toAccountId: 'a2',
            }),
        )
    })

    it('clears transfer-only fields when changing to an expense', async () => {
        const user = userEvent.setup()
        const onSubmit = vi.fn()

        render(
            <TransactionForm
                mode="edit"
                accounts={[createAccount(), createAccount({ id: 'a2', name: 'Savings' })]}
                sections={defaultSections}
                initialValues={{
                    type: 'TRANSFER',
                    amount: 20,
                    date: '2026-06-01',
                    accountId: null,
                    fromAccountId: 'a1',
                    toAccountId: 'a2',
                    categoryId: null,
                    merchant: null,
                    note: 'Move money',
                }}
                onSubmit={onSubmit}
            />,
        )

        await chooseOption(user, 'Type', 'Expense')
        await chooseOption(user, 'Account', 'Checking')
        await user.click(screen.getByRole('button', { name: 'Save' }))

        await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1))
        expect(onSubmit).toHaveBeenCalledWith(
            expect.objectContaining({
                type: 'EXPENSE',
                accountId: 'a1',
                fromAccountId: null,
                toAccountId: null,
            }),
        )
    })

    it('parses decimal currency input as a numeric transaction amount', async () => {
        const user = userEvent.setup()
        const onSubmit = vi.fn()

        render(
            <TransactionForm
                mode="edit"
                accounts={[createAccount()]}
                sections={defaultSections}
                initialValues={{
                    type: 'EXPENSE',
                    amount: 20,
                    date: '2026-06-01',
                    accountId: 'a1',
                    fromAccountId: null,
                    toAccountId: null,
                    categoryId: null,
                    merchant: null,
                    note: null,
                }}
                onSubmit={onSubmit}
            />,
        )

        const amount = screen.getByRole('textbox', { name: 'Amount' })
        await user.clear(amount)
        await user.type(amount, '123.45')
        await user.click(screen.getByRole('button', { name: 'Save' }))

        await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1))
        expect(onSubmit).toHaveBeenCalledWith(expect.objectContaining({ amount: 123.45 }))
    })

    it('exposes all transaction types as an accessible segmented radio group', async () => {
        const user = userEvent.setup()

        render(
            <TransactionForm
                mode="edit"
                accounts={[createAccount()]}
                sections={defaultSections}
                initialValues={{
                    type: 'EXPENSE',
                    amount: 20,
                    date: '2026-06-01',
                    accountId: 'a1',
                    fromAccountId: null,
                    toAccountId: null,
                    categoryId: null,
                    merchant: null,
                    note: null,
                }}
                onSubmit={vi.fn()}
            />,
        )

        const group = screen.getByRole('radiogroup', { name: 'Type' })
        expect(within(group).getAllByRole('radio')).toHaveLength(3)
        expect(within(group).getByRole('radio', { name: 'Expense' })).toHaveAttribute(
            'aria-checked',
            'true',
        )
        await user.click(within(group).getByRole('radio', { name: 'Transfer' }))
        expect(within(group).getByRole('radio', { name: 'Transfer' })).toHaveAttribute(
            'aria-checked',
            'true',
        )
    })

    it('submits a selected calendar day as a local date-only value', async () => {
        const user = userEvent.setup()
        const onSubmit = vi.fn()

        render(
            <TransactionForm
                mode="edit"
                accounts={[createAccount()]}
                sections={defaultSections}
                initialValues={{
                    type: 'EXPENSE',
                    amount: 20,
                    date: '2026-06-01',
                    accountId: 'a1',
                    fromAccountId: null,
                    toAccountId: null,
                    categoryId: null,
                    merchant: null,
                    note: null,
                }}
                onSubmit={onSubmit}
            />,
        )

        await user.click(screen.getByRole('button', { name: /Choose transaction date:/ }))
        await user.click(await screen.findByRole('button', { name: /June 15th, 2026/ }))
        await user.click(screen.getByRole('button', { name: 'Save' }))

        await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1))
        expect(onSubmit).toHaveBeenCalledWith(expect.objectContaining({ date: '2026-06-15' }))
    })

    it('shows semantic account and category previews in mobile selection rows', async () => {
        const restoreMatchMedia = mockMatchMedia(true)
        const category = createCategory()
        render(
            <TransactionForm
                mode="edit"
                accounts={[createAccount({ icon: 'wallet', color: 'success' })]}
                sections={[createSectionWithCategories([category], { color: 'warning' })]}
                initialValues={{
                    type: 'EXPENSE',
                    amount: 20,
                    date: '2026-06-01',
                    accountId: 'a1',
                    fromAccountId: null,
                    toAccountId: null,
                    categoryId: category.id,
                    merchant: null,
                    note: null,
                }}
                onSubmit={vi.fn()}
            />,
        )

        const accountTrigger = screen.getByRole('button', { name: 'Account: Checking' })
        expect(accountTrigger.querySelector('.lucide-wallet')).toBeInTheDocument()
        expect(accountTrigger.querySelector('.rounded-xl')).toHaveClass('bg-success')

        const categoryTrigger = screen.getByRole('button', {
            name: `Category: ${category.name}`,
        })
        expect(categoryTrigger.querySelector('.lucide-shopping-cart')).toBeInTheDocument()
        expect(categoryTrigger.querySelector('.rounded-full')).toHaveClass('bg-warning')
        restoreMatchMedia()
    })

    it('selects a different category without changing transaction type', async () => {
        const user = userEvent.setup()
        const onSubmit = vi.fn()
        const category = createCategory()

        render(
            <TransactionForm
                mode="edit"
                accounts={[createAccount()]}
                sections={[createSectionWithCategories([category])]}
                initialValues={{
                    type: 'EXPENSE',
                    amount: 20,
                    date: '2026-06-01',
                    accountId: 'a1',
                    fromAccountId: null,
                    toAccountId: null,
                    categoryId: category.id,
                    merchant: null,
                    note: null,
                }}
                onSubmit={onSubmit}
            />,
        )

        await chooseOption(user, 'Category', 'Groceries')
        await user.click(screen.getByRole('button', { name: 'Save' }))

        await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1))
        expect(onSubmit).toHaveBeenCalledWith(expect.objectContaining({ categoryId: 'cat-1' }))
    })

    it.each(['INCOME', 'EXPENSE'] as const)(
        'preselects the renamed system category ID for a new %s transaction',
        async (type) => {
            const user = userEvent.setup()
            const onSubmit = vi.fn()
            const defaultCategory = createCategory({
                id: 'default-category-id',
                name: 'Miscellaneous',
                icon: 'banknote',
                isSystem: true,
            })
            const sections = [
                createSectionWithCategories([defaultCategory], {
                    name: 'General',
                    color: 'info',
                    isSystem: true,
                }),
            ]
            const restoreMatchMedia = mockMatchMedia(true)

            render(
                <TransactionForm
                    mode="create"
                    accounts={[
                        createAccount({ id: 'regular-account' }),
                        createAccount({
                            id: 'default-category-account',
                            name: 'Household account',
                            isSystem: true,
                        }),
                    ]}
                    sections={sections}
                    onSubmit={onSubmit}
                />,
            )

            const categoryTrigger = await screen.findByRole('button', {
                name: 'Category: Miscellaneous',
            })
            expect(categoryTrigger.querySelector('.lucide-banknote')).toBeInTheDocument()
            expect(categoryTrigger.querySelector('.rounded-full')).toHaveClass('bg-info')

            await chooseOption(user, 'Type', type === 'INCOME' ? 'Income' : 'Expense')
            await user.type(screen.getByRole('textbox', { name: 'Amount' }), '20')
            await chooseOption(user, 'Account', 'Checking')
            await user.click(screen.getByRole('button', { name: 'Save' }))
            await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1))
            expect(onSubmit).toHaveBeenCalledWith(
                expect.objectContaining({ type, categoryId: 'default-category-id' }),
            )
            restoreMatchMedia()
        },
    )

    it.each(['INCOME', 'EXPENSE'] as const)(
        'preselects a renamed default account for a new %s transaction with initial values',
        async (type) => {
            const user = userEvent.setup()
            const onSubmit = vi.fn()
            const defaultAccount = createAccount({
                id: 'default-account',
                name: 'Household account',
                isSystem: true,
            })

            render(
                <TransactionForm
                    mode="create"
                    accounts={[createAccount(), defaultAccount]}
                    sections={defaultSections}
                    initialValues={{
                        type,
                        amount: 20,
                        date: '2026-06-01',
                        accountId: null,
                        fromAccountId: null,
                        toAccountId: null,
                        categoryId: null,
                        merchant: null,
                        note: null,
                    }}
                    onSubmit={onSubmit}
                />,
            )

            await user.click(screen.getByRole('button', { name: 'Save' }))
            await waitFor(() =>
                expect(onSubmit).toHaveBeenCalledWith(
                    expect.objectContaining({ type, accountId: defaultAccount.id }),
                ),
            )
        },
    )

    it('waits for account options before selecting the default account', async () => {
        const user = userEvent.setup()
        const onSubmit = vi.fn()
        const defaultAccount = createAccount({ isSystem: true, name: 'Household account' })
        const initialValues = {
            type: 'EXPENSE' as const,
            amount: 20,
            date: '2026-06-01',
            accountId: null,
            fromAccountId: null,
            toAccountId: null,
            categoryId: null,
            merchant: null,
            note: null,
        }
        const { rerender } = render(
            <TransactionForm
                mode="create"
                accounts={[defaultAccount]}
                sections={defaultSections}
                optionsAvailable={{ accounts: false, categories: true }}
                initialValues={initialValues}
                onSubmit={onSubmit}
            />,
        )

        await user.click(screen.getByRole('button', { name: 'Save' }))
        expect(onSubmit).not.toHaveBeenCalled()

        rerender(
            <TransactionForm
                mode="create"
                accounts={[defaultAccount]}
                sections={defaultSections}
                optionsAvailable={{ accounts: true, categories: true }}
                initialValues={initialValues}
                onSubmit={onSubmit}
            />,
        )
        await user.click(screen.getByRole('button', { name: 'Save' }))
        await waitFor(() =>
            expect(onSubmit).toHaveBeenCalledWith(
                expect.objectContaining({ accountId: defaultAccount.id }),
            ),
        )
    })

    it('does not replace an explicitly selected account during type changes or refetches', async () => {
        const user = userEvent.setup()
        const onSubmit = vi.fn()
        const defaultAccount = createAccount({
            id: 'default-account',
            name: 'Household account',
            isSystem: true,
        })
        const selectedAccount = createAccount({ id: 'selected-account', name: 'Travel account' })
        const initialValues = {
            type: 'EXPENSE' as const,
            amount: 20,
            date: '2026-06-01',
            accountId: null,
            fromAccountId: null,
            toAccountId: null,
            categoryId: null,
            merchant: null,
            note: null,
        }
        const { rerender } = render(
            <TransactionForm
                mode="create"
                accounts={[defaultAccount, selectedAccount]}
                sections={defaultSections}
                initialValues={initialValues}
                onSubmit={onSubmit}
            />,
        )

        await chooseOption(user, 'Account', selectedAccount.name)
        await chooseOption(user, 'Type', 'Income')
        await chooseOption(user, 'Type', 'Expense')
        rerender(
            <TransactionForm
                mode="create"
                accounts={[{ ...defaultAccount, name: 'Renamed default account' }, selectedAccount]}
                sections={defaultSections}
                initialValues={initialValues}
                onSubmit={onSubmit}
            />,
        )
        await user.click(screen.getByRole('button', { name: 'Save' }))

        await waitFor(() =>
            expect(onSubmit).toHaveBeenCalledWith(
                expect.objectContaining({ accountId: selectedAccount.id }),
            ),
        )
    })

    it('does not select a default account for a new transfer', () => {
        const restoreMatchMedia = mockMatchMedia(true)
        render(
            <TransactionForm
                mode="create"
                accounts={[createAccount({ isSystem: true })]}
                sections={defaultSections}
                initialValues={{
                    type: 'TRANSFER',
                    amount: 20,
                    date: '2026-06-01',
                    accountId: null,
                    fromAccountId: null,
                    toAccountId: null,
                    categoryId: null,
                    merchant: null,
                    note: null,
                }}
                onSubmit={vi.fn()}
            />,
        )

        expect(
            screen.getByRole('button', { name: 'From account: Select account' }),
        ).toBeInTheDocument()
        expect(
            screen.getByRole('button', { name: 'To account: Select account' }),
        ).toBeInTheDocument()
        restoreMatchMedia()
    })

    it('requires an account when no system account metadata exists', async () => {
        const user = userEvent.setup()
        const onSubmit = vi.fn()
        render(
            <TransactionForm
                mode="create"
                accounts={[createAccount()]}
                sections={defaultSections}
                initialValues={{
                    type: 'EXPENSE',
                    amount: 20,
                    date: '2026-06-01',
                    accountId: null,
                    fromAccountId: null,
                    toAccountId: null,
                    categoryId: null,
                    merchant: null,
                    note: null,
                }}
                onSubmit={onSubmit}
            />,
        )

        await user.click(screen.getByRole('button', { name: 'Save' }))
        expect(onSubmit).not.toHaveBeenCalled()
    })

    it('shows an accessible error when a transfer uses the same account twice', async () => {
        const user = userEvent.setup()

        render(
            <TransactionForm
                mode="edit"
                accounts={[createAccount()]}
                sections={defaultSections}
                initialValues={{
                    type: 'TRANSFER',
                    amount: 20,
                    date: '2026-06-01',
                    accountId: null,
                    fromAccountId: 'a1',
                    toAccountId: 'a1',
                    categoryId: null,
                    merchant: null,
                    note: null,
                }}
                onSubmit={vi.fn()}
            />,
        )

        await user.click(screen.getByRole('button', { name: 'Save' }))

        expect(
            await screen.findByText('From and To accounts must be different'),
        ).toBeInTheDocument()
        const toAccountField =
            screen.queryByRole('button', { name: 'To account: Checking' }) ??
            screen.getByRole('combobox', { name: 'To account' })
        expect(toAccountField).toHaveAttribute('aria-describedby', 'toAccountId-error')
    })

    it('prevents a second submit while the first submission is pending', async () => {
        const user = userEvent.setup()
        let resolveSubmission: (() => void) | undefined
        const onSubmit = vi.fn(
            () =>
                new Promise<void>((resolve) => {
                    resolveSubmission = resolve
                }),
        )

        render(
            <TransactionForm
                mode="edit"
                accounts={[createAccount()]}
                sections={defaultSections}
                initialValues={{
                    type: 'EXPENSE',
                    amount: 20,
                    date: '2026-06-01',
                    accountId: 'a1',
                    fromAccountId: null,
                    toAccountId: null,
                    categoryId: null,
                    merchant: null,
                    note: null,
                }}
                onSubmit={onSubmit}
            />,
        )

        const saveButton = screen.getByRole('button', { name: 'Save' })
        await user.click(saveButton)
        await waitFor(() => expect(saveButton).toHaveAttribute('aria-disabled', 'true'))
        await user.click(saveButton)

        expect(onSubmit).toHaveBeenCalledTimes(1)
        resolveSubmission?.()
        await waitFor(() => expect(saveButton).not.toHaveAttribute('aria-disabled', 'true'))
    })
})
