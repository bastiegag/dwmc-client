import { formatCurrency } from '@/lib/format-currency'

type SummaryCardProps = {
    label: string
    value: number | null
    isLoading?: boolean
    isPrimary?: boolean
    tone?: 'default' | 'success'
}

export const SummaryCard = ({
    label,
    value,
    isLoading = false,
    isPrimary = false,
    tone = 'default',
}: SummaryCardProps) => (
    <div className={`grid min-w-0 gap-1 ${isPrimary ? 'text-left' : 'text-left sm:text-center'}`}>
        <dt
            className={`text-xs font-medium uppercase leading-tight tracking-wide ${isPrimary ? 'text-foreground' : 'text-muted-foreground'}`}
        >
            {label}
        </dt>
        <dd
            className={`m-0 min-w-0 break-words font-semibold leading-tight tabular-nums ${tone === 'success' ? 'text-success-foreground' : 'text-foreground'} ${isPrimary ? 'text-2xl sm:text-3xl' : 'text-base sm:text-lg'}`}
        >
            {value === null ? (
                isLoading ? (
                    <span role="status">Loading…</span>
                ) : (
                    'Unavailable'
                )
            ) : (
                formatCurrency(value)
            )}
        </dd>
    </div>
)

export default SummaryCard
