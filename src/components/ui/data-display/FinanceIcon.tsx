import { type LucideIcon, Wallet } from 'lucide-react'

import { cn } from '@/lib/utils'
import { getFinanceIconOption } from '@/shared/finance-icons'
import { getSemanticColorClassName, isSemanticColor } from '@/shared/semantic-colors'

export type FinanceIconShape = 'circle' | 'rounded'
export type FinanceIconSize = 'sm' | 'md'

export type FinanceIconProps = {
    icon?: unknown
    color?: unknown
    shape?: FinanceIconShape
    size?: FinanceIconSize
    'aria-label'?: string
    className?: string
    fallbackIcon?: LucideIcon
}

const shapeClasses: Record<FinanceIconShape, string> = {
    circle: 'rounded-full',
    rounded: 'rounded-xl',
}

const sizeClasses: Record<FinanceIconSize, { container: string; icon: string }> = {
    sm: { container: 'size-7', icon: 'size-3.5' },
    md: { container: 'size-9', icon: 'size-4' },
}

export const FinanceIcon = ({
    icon,
    color,
    shape = 'circle',
    size = 'md',
    'aria-label': ariaLabel,
    className,
    fallbackIcon: FallbackIcon = Wallet,
}: FinanceIconProps) => {
    const Icon =
        typeof icon === 'string'
            ? (getFinanceIconOption(icon)?.Component ?? FallbackIcon)
            : FallbackIcon
    const validColor = isSemanticColor(color) ? color : undefined
    const { container, icon: iconSize } = sizeClasses[size]

    return (
        <span
            className={cn(
                'grid shrink-0 place-items-center',
                shapeClasses[shape],
                container,
                validColor ? getSemanticColorClassName(validColor) : 'bg-muted text-foreground',
                className,
            )}
            style={validColor ? { color: `var(--${validColor}-foreground)` } : undefined}
            aria-hidden={ariaLabel ? undefined : true}
            aria-label={ariaLabel}
            role={ariaLabel ? 'img' : undefined}
        >
            <Icon className={iconSize} aria-hidden="true" />
        </span>
    )
}
