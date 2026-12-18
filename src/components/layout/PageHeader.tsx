import type { ReactNode } from 'react'

import { cn } from '@/lib/utils'

export interface PageHeaderProps {
    title: string
    description?: string
    id?: string
    className?: string
    actions?: ReactNode
    actionsClassName?: string
    hideTitle?: boolean
}

export const PageHeader = ({
    title,
    description,
    id,
    className,
    actions,
    actionsClassName,
    hideTitle = false,
}: PageHeaderProps) => {
    if (hideTitle && !actions) {
        return (
            <h1 id={id} className="sr-only">
                {title}
            </h1>
        )
    }

    if (hideTitle) {
        return (
            <div className={cn('flex justify-end', className)}>
                <h1 id={id} className="sr-only">
                    {title}
                </h1>
                <div className={cn('flex shrink-0 items-center gap-2', actionsClassName)}>
                    {actions}
                </div>
            </div>
        )
    }

    return (
        <div
            className={cn(
                'flex flex-col gap-4',
                'sm:flex-row sm:items-start sm:justify-between',
                className,
            )}
        >
            <div className="min-w-0 space-y-1">
                <h1 id={id} className="text-page-title">
                    {title}
                </h1>

                {description && <p className="text-sm text-muted-foreground">{description}</p>}
            </div>

            {actions && (
                <div className={cn('flex shrink-0 items-center gap-2', actionsClassName)}>
                    {actions}
                </div>
            )}
        </div>
    )
}
