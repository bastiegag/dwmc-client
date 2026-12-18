import { Target } from 'lucide-react'

import { EmptyState } from '@/components/ui'

type EmptyProps = {
    month: string
    readOnly?: boolean
}

const toLabel = (month: string) => {
    try {
        const [y, m] = month.split('-').map(Number)
        const d = new Date(Date.UTC(y, m - 1, 1))
        return new Intl.DateTimeFormat('en-CA', { month: 'long', year: 'numeric' }).format(d)
    } catch {
        return month
    }
}

export const EmptyBudgetsState = ({ month, readOnly = false }: EmptyProps) => {
    const monthLabel = toLabel(month)
    return (
        <EmptyState
            icon={Target}
            title={readOnly ? 'No budgets to show' : 'No budgets yet'}
            description={
                readOnly
                    ? `There are no budgets for ${monthLabel}. The Remaining view shows progress for the selected month.`
                    : `Get started by creating your first budget for ${monthLabel}.`
            }
        />
    )
}

export default EmptyBudgetsState
