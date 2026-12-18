import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'

import type { SummaryRecentTransaction } from '@/features/dashboard/types/summary.types'

import { formatCurrency } from '@/lib/format-currency'
import { render, screen, within } from '@/test/utils/render'

import { RecentTransactionsCard } from './RecentTransactionsCard'

const transactions: SummaryRecentTransaction[] = [
    {
        id: 'expense',
        type: 'EXPENSE',
        amount: 45.5,
        date: '2026-06-30T12:00:00.000Z',
        merchant: 'Grocery Store',
        note: null,
        accountId: 'checking',
        categoryId: 'groceries',
        account: {
            id: 'checking',
            name: 'Household account',
            isSystem: true,
            color: 'primary',
            icon: 'wallet',
        },
        category: {
            id: 'groceries',
            name: 'Groceries',
            icon: 'shopping-bag',
            sectionId: 'needs',
        },
    },
    {
        id: 'income',
        type: 'INCOME',
        amount: 3200,
        date: '2026-06-15',
        merchant: null,
        note: 'Monthly salary',
        accountId: 'checking',
        categoryId: 'salary',
        category: {
            id: 'salary',
            name: 'Salary',
            icon: 'briefcase-business',
            sectionId: 'income',
        },
    },
]

describe('RecentTransactionsCard', () => {
    it('renders clickable rows and navigates to the explicitly supplied current month', async () => {
        const user = userEvent.setup()
        const onEdit = vi.fn()
        render(
            <RecentTransactionsCard
                transactions={transactions}
                month="2026-11"
                sectionColorsById={{ needs: 'secondary', income: 'success' }}
                onEdit={onEdit}
            />,
            { initialEntries: ['/dashboard?month=2026-05'] },
        )

        const list = screen.getByRole('list', { name: 'Recent transactions' })
        expect(within(list).getAllByRole('listitem')).toHaveLength(2)
        expect(screen.getByText('Groceries · Household account')).toBeInTheDocument()
        expect(screen.getByText('Salary')).toBeInTheDocument()
        expect(
            screen.getByText((_, element) => element?.textContent === formatCurrency(45.5)),
        ).toBeInTheDocument()
        expect(screen.getByText('Jun 30, 2026')).toBeInTheDocument()
        expect(screen.getByRole('link', { name: 'View all transactions' })).toHaveAttribute(
            'href',
            '/transactions/list?month=2026-11',
        )
        await user.click(screen.getByRole('button', { name: /Grocery Store/ }))
        expect(onEdit).toHaveBeenCalledWith('expense')
    })

    it('uses a neutral badge and fallback context when category data is unavailable', () => {
        const missingCategory = {
            ...transactions[0],
            category: null,
            categoryId: 'missing-category',
        }

        render(
            <RecentTransactionsCard
                transactions={[missingCategory]}
                month="2026-11"
                onEdit={vi.fn()}
            />,
        )

        expect(screen.getByText(/Category unavailable/)).toBeInTheDocument()
        expect(screen.getByRole('img', { name: 'expense transaction' })).toHaveClass('bg-muted')
    })

    it('omits synthetic descriptions and account direction not present in the Dashboard response', () => {
        const transferWithoutNote: SummaryRecentTransaction = {
            ...transactions[0],
            id: 'transfer-without-note',
            type: 'TRANSFER',
            merchant: null,
            note: null,
            categoryId: null,
            category: null,
        }
        const transferWithNote: SummaryRecentTransaction = {
            ...transferWithoutNote,
            id: 'transfer-with-note',
            note: 'Reserve account transfer',
            account: null,
        }
        const missingDescription: SummaryRecentTransaction = {
            ...transactions[0],
            id: 'missing-description',
            merchant: ' \t ',
            note: '',
            account: null,
            categoryId: null,
            category: null,
        }

        render(
            <RecentTransactionsCard
                transactions={[transferWithoutNote, transferWithNote, missingDescription]}
                month="2026-11"
                onEdit={vi.fn()}
            />,
        )

        const list = screen.getByRole('list', { name: 'Recent transactions' })
        const transferRows = within(list).getAllByRole('button', { name: /TRANSFER/ })
        expect(transferRows).toHaveLength(2)
        expect(transferRows[0]).not.toHaveAccessibleName(/Household account/)
        expect(screen.getAllByText('TRANSFER')).toHaveLength(2)
        expect(screen.getByText('Reserve account transfer')).toBeInTheDocument()
        expect(screen.queryByText('Transfer', { exact: true })).not.toBeInTheDocument()
        expect(screen.queryByText('No description')).not.toBeInTheDocument()
    })

    it('keeps the card and navigation for an empty recent list', () => {
        render(<RecentTransactionsCard transactions={[]} month="2026-11" onEdit={vi.fn()} />, {
            initialEntries: ['/dashboard?month=2026-05'],
        })

        expect(screen.getByText('No recent transactions.')).toBeInTheDocument()
        expect(screen.getByRole('link', { name: 'View all transactions' })).toHaveAttribute(
            'href',
            '/transactions/list?month=2026-11',
        )
    })
})
