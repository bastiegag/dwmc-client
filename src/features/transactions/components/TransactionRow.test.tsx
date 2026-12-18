import { describe, expect, it } from 'vitest'

import { formatCurrency } from '@/lib/format-currency'
import { render, screen, within } from '@/test/utils/render'

import { TransactionRow } from './TransactionRow'

describe('TransactionRow', () => {
    it('uses the category row treatment and adds a decorative chevron only when interactive', () => {
        const { rerender } = render(
            <TransactionRow
                type="EXPENSE"
                amount={84.32}
                date="2026-11-06"
                description="Neighbourhood Market"
                onSelect={() => undefined}
            />,
        )

        const button = screen.getByRole('button', { name: /Neighbourhood Market/ })
        expect(button).toHaveClass('min-h-12', 'px-2', 'py-2', 'gap-3', 'hover:bg-accent/70')
        expect(button.querySelector('.lucide-chevron-right')).toHaveAttribute('aria-hidden', 'true')

        rerender(
            <TransactionRow
                type="EXPENSE"
                amount={84.32}
                date="2026-11-06"
                description="Neighbourhood Market"
            />,
        )

        expect(screen.queryByRole('button')).not.toBeInTheDocument()
        expect(document.querySelector('.lucide-chevron-right')).not.toBeInTheDocument()
    })

    it('formats the raw amount and calendar date while keeping transaction type visible', () => {
        render(
            <TransactionRow
                type="EXPENSE"
                amount={84.32}
                date="2026-11-06T23:30:00.000Z"
                description="Neighbourhood Market"
                secondaryText="Groceries · Chequing"
            />,
        )

        expect(screen.getByText('Neighbourhood Market')).toBeInTheDocument()
        expect(screen.getByText('EXPENSE')).toBeInTheDocument()
        expect(screen.getByText('Groceries · Chequing')).toBeInTheDocument()
        expect(
            screen.getByText((_, element) => element?.textContent === formatCurrency(84.32)),
        ).toBeInTheDocument()
        expect(screen.getByText('Nov 6, 2026')).toHaveAttribute('datetime', '2026-11-06')
    })

    it('can omit the row date when grouped by date', () => {
        render(
            <TransactionRow
                type="EXPENSE"
                amount={125.75}
                date="2026-11-06"
                description="Reconciliation"
                secondaryText="Chequing"
                showDate={false}
            />,
        )

        expect(
            screen.getByText(
                (_, element) =>
                    element?.children.length === 0 &&
                    element.textContent === formatCurrency(125.75),
            ),
        ).toBeInTheDocument()
        expect(screen.queryByText('Nov 6, 2026')).not.toBeInTheDocument()
        expect(screen.getByRole('img', { name: 'expense transaction' })).toBeInTheDocument()
    })

    it('uses semantic display formatting for income and transfers', () => {
        const { rerender } = render(
            <TransactionRow type="INCOME" amount={2000} date="2026-11-06" />,
        )

        const incomeAmount = screen.getByText(
            (_, element) => element?.textContent === `+${formatCurrency(2000)}`,
        )
        expect(incomeAmount).toHaveClass('text-success')

        rerender(<TransactionRow type="TRANSFER" amount={400} date="2026-11-06" />)

        const transferAmount = screen.getByText(
            (_, element) => element?.textContent === `(${formatCurrency(400)})`,
        )
        expect(transferAmount).toHaveClass('text-muted-foreground')
    })

    it.each([null, '', ' \t ', undefined])(
        'omits an empty description while retaining accessible row details (%s)',
        (description) => {
            render(
                <TransactionRow
                    type="EXPENSE"
                    amount={84.32}
                    date="2026-11-06"
                    description={description}
                    secondaryText="Groceries · Main account"
                    onSelect={() => undefined}
                />,
            )

            const row = screen.getByRole('button', {
                name: /EXPENSE.*Groceries.*Main account/,
            })
            expect(row).toBeVisible()
            expect(within(row).getByText('EXPENSE')).toBeInTheDocument()
            expect(row.querySelector('.text-sm.font-medium.leading-snug')).not.toBeInTheDocument()
            expect(row).toHaveAccessibleName(/EXPENSE.*Groceries.*Main account/)
        },
    )
})
