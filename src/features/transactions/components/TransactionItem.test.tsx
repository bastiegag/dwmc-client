import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'

import TransactionItem from '@/features/transactions/components/TransactionItem'

import { formatCurrency } from '@/lib/format-currency'
import { createTransaction } from '@/test/fixtures/domain'
import { render, screen } from '@/test/utils/render'

describe('TransactionItem', () => {
    it('opens the edit callback from the full transaction row', async () => {
        const user = userEvent.setup()
        const onEdit = vi.fn()
        const transaction = createTransaction({ merchant: null, note: 'Opening balance' })

        render(<TransactionItem transaction={transaction} onEdit={onEdit} />)

        const row = screen.getByRole('button', { name: /Opening balance/ })
        expect(row).toBeInTheDocument()
        expect(
            screen.queryByRole('button', { name: /Actions for transaction/ }),
        ).not.toBeInTheDocument()
        expect(
            screen.queryByRole('menuitem', { name: /Delete transaction/ }),
        ).not.toBeInTheDocument()
        expect(
            screen.queryByRole('menuitem', { name: /Delete transaction/ }),
        ).not.toBeInTheDocument()
        await user.click(row)
        expect(onEdit).toHaveBeenCalledTimes(1)
        expect(onEdit).toHaveBeenCalledWith(transaction)
    })

    it.each(['{Enter}', ' '])('supports keyboard activation with %s', async (key) => {
        const user = userEvent.setup()
        const onEdit = vi.fn()

        render(<TransactionItem transaction={createTransaction()} onEdit={onEdit} />)
        const row = screen.getByRole('button', { name: /Local Market/ })
        row.focus()
        await user.keyboard(key)

        expect(onEdit).toHaveBeenCalledTimes(1)
    })

    it('renders a neutral fallback for both missing transfer account relations', () => {
        const transaction = createTransaction({
            type: 'TRANSFER',
            date: 'not-a-date',
            merchant: null,
            note: null,
            account: null,
            fromAccount: null,
            toAccount: null,
        })

        render(<TransactionItem transaction={transaction} onEdit={vi.fn()} />)

        expect(screen.getByText('not-a-date')).toBeInTheDocument()
        expect(screen.getByText('TRANSFER')).toBeInTheDocument()
        expect(screen.getByText('Deleted account → Deleted account')).toBeInTheDocument()
        expect(screen.queryByText('Transfer', { exact: true })).not.toBeInTheDocument()
        expect(
            screen.getByRole('button', { name: /TRANSFER.*Deleted account.*Deleted account/ }),
        ).toBeInTheDocument()
    })

    it.each([
        ['INCOME', 'Payroll'],
        ['EXPENSE', 'Neighbourhood Market'],
    ] as const)('uses the %s merchant before its note', (type, merchant) => {
        render(
            <TransactionItem
                transaction={createTransaction({
                    type,
                    merchant,
                    note: 'Additional user note',
                })}
                onEdit={vi.fn()}
            />,
        )

        expect(screen.getByText(merchant)).toBeInTheDocument()
        expect(screen.queryByText('Additional user note')).not.toBeInTheDocument()
    })

    it.each([null, '', ' \t '])(
        'uses the note when the merchant is absent or blank (%s)',
        (merchant) => {
            render(
                <TransactionItem
                    transaction={createTransaction({ merchant, note: 'Useful user note' })}
                    onEdit={vi.fn()}
                />,
            )

            expect(screen.getByText('Useful user note')).toBeInTheDocument()
        },
    )

    it.each([null, '', ' \t '])(
        'does not invent a description when merchant and note are blank (%s)',
        (emptyValue) => {
            render(
                <TransactionItem
                    transaction={createTransaction({
                        merchant: emptyValue,
                        note: emptyValue,
                    })}
                    onEdit={vi.fn()}
                />,
            )

            const row = screen.getByRole('button', {
                name: /EXPENSE.*Groceries.*Checking/,
            })
            expect(screen.getByText('EXPENSE')).toBeInTheDocument()
            expect(screen.queryByText('No description')).not.toBeInTheDocument()
            expect(row.querySelector('.text-sm.font-medium.leading-snug')).not.toBeInTheDocument()
        },
    )

    it('shows a transfer note without repeating its type and preserves account direction', () => {
        const transaction = createTransaction({
            type: 'TRANSFER',
            merchant: null,
            note: 'Move savings to the reserve',
            accountId: null,
            account: null,
            categoryId: null,
            category: null,
            fromAccount: {
                id: 'main',
                name: 'Main account',
                isSystem: true,
                color: 'primary',
                icon: 'wallet',
            },
            toAccount: {
                id: 'savings',
                name: 'Savings',
                isSystem: false,
                color: 'success',
                icon: 'piggy-bank',
            },
        })

        render(<TransactionItem transaction={transaction} onEdit={vi.fn()} />)

        expect(screen.getByText('Move savings to the reserve')).toBeInTheDocument()
        expect(screen.getByText('TRANSFER')).toBeInTheDocument()
        expect(screen.getByText('Main account → Savings')).toBeInTheDocument()
        expect(screen.queryByText('Transfer', { exact: true })).not.toBeInTheDocument()
    })

    it.each(['INCOME', 'EXPENSE'] as const)(
        'shows the deleted account fallback for %s transactions',
        (type) => {
            const transaction = createTransaction({
                type,
                accountId: null,
                account: null,
            })

            render(<TransactionItem transaction={transaction} onEdit={vi.fn()} />)

            expect(screen.getByText(/· Deleted account/)).toBeInTheDocument()
        },
    )

    it.each([
        ['INCOME', 'INCOME', 1250.5],
        ['EXPENSE', 'EXPENSE', 87.25],
        ['TRANSFER', 'TRANSFER', 500],
    ] as const)('renders %s with a formatted amount and text label', (type, label, amount) => {
        render(
            <TransactionItem transaction={createTransaction({ type, amount })} onEdit={vi.fn()} />,
        )

        expect(screen.getByText(label)).toBeInTheDocument()
        const displayedAmount =
            type === 'INCOME'
                ? `+${formatCurrency(amount)}`
                : type === 'TRANSFER'
                  ? `(${formatCurrency(amount)})`
                  : formatCurrency(amount)
        expect(
            screen.getByText((_, element) => element?.textContent === displayedAmount),
        ).toBeInTheDocument()
    })

    it('keeps long category names readable in the selected row', () => {
        const transaction = createTransaction({
            category: {
                id: 'category-long',
                name: 'A very long category name that should remain readable on narrow screens',
                icon: 'shopping-bag',
                sectionId: 'section-1',
            },
            categoryId: 'category-long',
        })

        render(<TransactionItem transaction={transaction} onEdit={vi.fn()} />)

        expect(
            screen.getByText(
                /A very long category name that should remain readable on narrow screens/,
            ),
        ).toBeInTheDocument()
        expect(screen.getByRole('button', { name: /Local Market/ })).toBeVisible()
    })
})
