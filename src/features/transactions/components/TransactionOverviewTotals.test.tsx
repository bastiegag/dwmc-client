import { describe, expect, it } from 'vitest'

import { TransactionOverviewTotals } from '@/features/transactions/components/TransactionOverviewTotals'
import type { TransactionOverviewTotals as Totals } from '@/features/transactions/types/transaction.types'

import { formatCurrency, formatSignedCurrency } from '@/lib/format-currency'
import { render, screen, within } from '@/test/utils/render'

const createTotals = (overrides: Partial<Totals> = {}): Totals => ({
    incomeTotal: 125,
    expenseTotal: 75,
    transferTotal: 40,
    netTotal: 50,
    transactionCount: 3,
    ...overrides,
})

const normalizeCurrency = (value: string) => value.replace(/\u00a0/g, ' ')

describe('TransactionOverviewTotals', () => {
    it('renders backend totals and clearly signs positive net cash flow', () => {
        render(<TransactionOverviewTotals totals={createTotals()} />)
        const totals = screen.getByLabelText('Monthly financial totals')

        expect(within(totals).getByText(normalizeCurrency(formatCurrency(125)))).toBeInTheDocument()
        expect(within(totals).getByText(normalizeCurrency(formatCurrency(75)))).toBeInTheDocument()
        expect(within(totals).getByText(normalizeCurrency(formatCurrency(40)))).toHaveClass(
            'text-muted-foreground',
        )
        expect(within(totals).getByText(normalizeCurrency(formatSignedCurrency(50)))).toHaveClass(
            'text-success',
        )
    })

    it('distinguishes negative net cash flow and preserves zero values', () => {
        render(
            <TransactionOverviewTotals
                totals={createTotals({ incomeTotal: 0, expenseTotal: 100, netTotal: -100 })}
            />,
        )
        const totals = screen.getByLabelText('Monthly financial totals')

        expect(within(totals).getByText(normalizeCurrency(formatSignedCurrency(-100)))).toHaveClass(
            'text-destructive',
        )
        expect(within(totals).getByText(normalizeCurrency(formatCurrency(0)))).toBeInTheDocument()
    })
})
