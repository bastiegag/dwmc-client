import { describe, expect, it } from 'vitest'

import { TransactionCashFlowChart } from '@/features/transactions/components/TransactionCashFlowChart'

import { formatCurrency } from '@/lib/format-currency'
import { createTransactionOverview } from '@/test/fixtures/domain'
import { render, screen, within } from '@/test/utils/render'

const normalizeCurrency = (value: string) => value.replace(/\u00a0/g, ' ')

describe('TransactionCashFlowChart', () => {
    it('uses the date-only series in order and provides an accessible data table', () => {
        const { dailyCashFlow } = createTransactionOverview()
        render(<TransactionCashFlowChart dailyCashFlow={dailyCashFlow} />)

        const chartGroup = screen.getByRole('group', { name: 'Daily income and expenses' })
        expect(within(chartGroup).getByText('Daily income and expenses')).toBeInTheDocument()
        expect(screen.getByRole('group', { name: 'Chart legend' })).toHaveTextContent(
            'IncomeExpenses',
        )

        const table = screen.getByRole('table', { name: 'Daily income and expenses' })
        const rows = within(table).getAllByRole('row')
        expect(rows).toHaveLength(31)
        const activeDate = within(table).getByText('Nov 18, 2026')
        expect(activeDate.closest('time')).toHaveAttribute('dateTime', '2026-11-18')
        expect(within(table).getByText(normalizeCurrency(formatCurrency(100)))).toBeInTheDocument()
    })
})
