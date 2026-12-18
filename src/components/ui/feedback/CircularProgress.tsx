import { forwardRef, type HTMLAttributes, type ReactNode } from 'react'

import { cn } from '@/lib/utils'

import type { ProgressColor } from './Progress'

export type CircularProgressSize = 'sm' | 'md' | 'lg'

export interface CircularProgressProps extends Omit<
    HTMLAttributes<HTMLDivElement>,
    'children' | 'role' | 'aria-valuemin' | 'aria-valuemax' | 'aria-valuenow' | 'aria-valuetext'
> {
    value?: number | null
    color?: ProgressColor
    indicatorClassName?: string
    size?: CircularProgressSize
    children?: ReactNode
    'aria-label'?: string
    'aria-labelledby'?: string
    'aria-valuetext'?: string
}

const colorClasses: Record<ProgressColor, string> = {
    default: 'stroke-foreground',
    primary: 'stroke-primary',
    secondary: 'stroke-secondary',
    destructive: 'stroke-destructive',
    warning: 'stroke-warning',
    success: 'stroke-success',
    info: 'stroke-info',
}

const sizeClasses: Record<CircularProgressSize, string> = {
    sm: 'size-12',
    md: 'size-[4.5rem]',
    lg: 'size-20',
}

const radius = 28
const circumference = 2 * Math.PI * radius

export const CircularProgress = forwardRef<HTMLDivElement, CircularProgressProps>(
    (
        {
            value,
            color = 'primary',
            indicatorClassName,
            size = 'md',
            className,
            children,
            'aria-valuetext': ariaValueText,
            ...props
        },
        ref,
    ) => {
        const progress =
            value === undefined
                ? 0
                : value !== null && Number.isFinite(value)
                  ? Math.min(100, Math.max(0, value))
                  : null
        const isUnavailable = progress === null

        return (
            <div
                {...props}
                ref={ref}
                role="progressbar"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={progress ?? undefined}
                aria-valuetext={
                    ariaValueText ?? (isUnavailable ? 'Progress unavailable' : undefined)
                }
                className={cn(
                    'relative inline-grid shrink-0 place-items-center',
                    sizeClasses[size],
                    className,
                )}
            >
                <svg
                    aria-hidden="true"
                    focusable="false"
                    viewBox="0 0 64 64"
                    className="absolute inset-0 size-full -rotate-90"
                >
                    <circle
                        cx="32"
                        cy="32"
                        r={radius}
                        fill="none"
                        stroke="var(--muted)"
                        strokeWidth="4"
                        strokeDasharray={isUnavailable ? '2 3' : undefined}
                        vectorEffect="non-scaling-stroke"
                    />
                    {progress !== null && progress > 0 ? (
                        <circle
                            cx="32"
                            cy="32"
                            r={radius}
                            fill="none"
                            strokeWidth="4"
                            strokeLinecap="round"
                            {...(progress < 100
                                ? {
                                      strokeDasharray: circumference,
                                      strokeDashoffset: circumference * (1 - progress / 100),
                                  }
                                : {})}
                            vectorEffect="non-scaling-stroke"
                            className={cn(colorClasses[color], indicatorClassName)}
                        />
                    ) : null}
                </svg>
                {children ? (
                    <span className="relative grid place-items-center">{children}</span>
                ) : null}
            </div>
        )
    },
)

CircularProgress.displayName = 'CircularProgress'
