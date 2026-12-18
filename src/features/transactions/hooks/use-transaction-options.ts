import { useMemo } from 'react'

import { useAccounts } from '@/features/accounts'
import { useSections } from '@/features/categories'

type TransactionOptionQueryOptions = {
    accountsEnabled?: boolean
    sectionsEnabled?: boolean
}

export const useTransactionOptions = ({
    accountsEnabled = true,
    sectionsEnabled = true,
}: TransactionOptionQueryOptions = {}) => {
    const accountsQuery = useAccounts({ enabled: accountsEnabled })
    const sectionsQuery = useSections({}, { enabled: sectionsEnabled })
    const sectionColorsById = useMemo(
        () => Object.fromEntries((sectionsQuery.data ?? []).map(({ id, color }) => [id, color])),
        [sectionsQuery.data],
    )

    return { accountsQuery, sectionsQuery, sectionColorsById }
}
