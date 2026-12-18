import { Card } from '@/components/ui'

import type { TransactionOverviewTotals as Totals } from '@/features/transactions/types/transaction.types'

import { formatCurrency, formatSignedCurrency } from '@/lib/format-currency'

type Props = {
    totals: Totals
}

export const TransactionOverviewTotals = ({ totals }: Props) => {
    const netColor =
        totals.netTotal > 0
            ? 'text-success'
            : totals.netTotal < 0
              ? 'text-destructive'
              : 'text-foreground'

    return (
        <Card title="Monthly totals" description="Transfers are excluded from net cash flow.">
            <dl
                aria-label="Monthly financial totals"
                className="grid min-w-0 grid-cols-2 gap-x-4 gap-y-5 lg:grid-cols-4"
            >
                <div className="min-w-0 space-y-1">
                    <dt className="text-sm text-muted-foreground">Income</dt>
                    <dd className="m-0 break-all text-base font-semibold tabular-nums text-success sm:text-lg">
                        {formatCurrency(totals.incomeTotal)}
                    </dd>
                </div>
                <div className="min-w-0 space-y-1">
                    <dt className="text-sm text-muted-foreground">Expenses</dt>
                    <dd className="m-0 break-all text-base font-semibold tabular-nums text-destructive sm:text-lg">
                        {formatCurrency(totals.expenseTotal)}
                    </dd>
                </div>
                <div className="min-w-0 space-y-1">
                    <dt className="text-sm text-muted-foreground">Net cash flow</dt>
                    <dd
                        className={`m-0 break-all text-base font-semibold tabular-nums sm:text-lg ${netColor}`}
                    >
                        {formatSignedCurrency(totals.netTotal)}
                    </dd>
                </div>
                <div className="min-w-0 space-y-1">
                    <dt className="text-sm text-muted-foreground">Transfers</dt>
                    <dd className="m-0 break-all text-base font-semibold tabular-nums text-muted-foreground sm:text-lg">
                        {formatCurrency(totals.transferTotal)}
                    </dd>
                </div>
            </dl>
        </Card>
    )
}
