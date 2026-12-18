import type { AriaAttributes } from 'react'

export const mergeDescribedBy = (...references: Array<string | undefined>): string | undefined => {
    const ids = references.flatMap((reference) =>
        reference ? reference.trim().split(/\s+/).filter(Boolean) : [],
    )
    const uniqueIds = [...new Set(ids)]

    return uniqueIds.length ? uniqueIds.join(' ') : undefined
}

export const isAriaInvalid = (value: AriaAttributes['aria-invalid']): boolean =>
    value === true || value === 'true' || value === 'grammar' || value === 'spelling'

export const getFieldDescribedBy = (
    id: string,
    ariaDescribedBy: string | undefined,
    description: string | undefined,
    error: string | undefined,
): string | undefined =>
    mergeDescribedBy(ariaDescribedBy, description && `${id}-description`, error && `${id}-error`)
