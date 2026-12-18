import { describe, expect, it, vi } from 'vitest'

import { TransactionList } from '@/features/transactions/components/TransactionList'

import { createTransaction } from '@/test/fixtures/domain'
import { render, screen, within } from '@/test/utils/render'

describe('TransactionList', () => {
    it('groups dates without changing the order of dates or transactions', () => {
        render(
            <TransactionList
                transactions={[
                    createTransaction({
                        id: 'transaction-1',
                        date: '2026-11-24',
                        merchant: 'First transaction',
                    }),
                    createTransaction({
                        id: 'transaction-2',
                        date: '2026-11-06',
                        merchant: 'Second transaction',
                    }),
                    createTransaction({
                        id: 'transaction-3',
                        date: '2026-11-24',
                        merchant: 'Third transaction',
                    }),
                ]}
                onEdit={vi.fn()}
            />,
        )

        const list = screen.getByRole('list', { name: 'Transactions' })
        const firstGroup = within(list).getByRole('region', {
            name: 'Tuesday, November 24, 2026',
        })
        const secondGroup = within(list).getByRole('region', {
            name: 'Friday, November 6, 2026',
        })

        expect(within(firstGroup).getAllByRole('listitem')).toHaveLength(2)
        expect(within(firstGroup).getAllByRole('listitem')[0]).toHaveTextContent(
            'First transaction',
        )
        expect(within(firstGroup).getAllByRole('listitem')[1]).toHaveTextContent(
            'Third transaction',
        )
        expect(within(secondGroup).getAllByRole('listitem')).toHaveLength(1)
        expect(within(secondGroup).getByText('Second transaction')).toBeInTheDocument()
    })
})
