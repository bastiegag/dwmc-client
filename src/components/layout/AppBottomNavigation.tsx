import { Link, useLocation } from 'react-router-dom'

import { LayoutDashboard, ReceiptText, Target, WalletCards } from 'lucide-react'

import { cn } from '@/lib/utils'
import { useSelectedMonth } from '@/shared/month'

import { getSearchWithoutPage } from './navigation-utils'

const navigation = [
    {
        name: 'Home',
        to: '/dashboard',
        icon: LayoutDashboard,
    },
    {
        name: 'Transactions',
        to: '/transactions',
        icon: ReceiptText,
        matchPrefix: true,
    },
    {
        name: 'Budgets',
        to: '/budgets',
        icon: Target,
        matchPrefix: true,
    },
    {
        name: 'Accounts',
        to: '/accounts',
        icon: WalletCards,
    },
] as const

const matchesPath = (pathname: string, path: string) =>
    pathname === path || pathname.startsWith(`${path}/`)

const isNavigationActive = (pathname: string, item: (typeof navigation)[number]): boolean => {
    if ('matchPrefix' in item && item.matchPrefix) {
        return matchesPath(pathname, item.to)
    }

    return pathname === item.to
}

export const AppBottomNavigation = () => {
    const { month } = useSelectedMonth()
    const location = useLocation()
    const { pathname } = location
    const transactionSearch = pathname.startsWith('/transactions')
        ? getSearchWithoutPage(location.search)
        : ''

    return (
        <nav
            aria-label="Main navigation"
            data-testid="mobile-bottom-nav"
            className={cn(
                'fixed inset-x-0 bottom-0 z-40',
                'h-[calc(6rem+env(safe-area-inset-bottom))]',
                'bg-card',
                'px-4 pt-3 pb-[env(safe-area-inset-bottom)]',
                'lg:hidden',
            )}
        >
            <ul className="grid h-full grid-cols-4 gap-1">
                {navigation.map((item) => {
                    const active = isNavigationActive(pathname, item)

                    const Icon = item.icon
                    const to =
                        item.to === '/budgets'
                            ? { pathname: item.to, search: `?month=${encodeURIComponent(month)}` }
                            : item.to === '/transactions'
                              ? { pathname: item.to, search: transactionSearch }
                              : item.to

                    return (
                        <li key={item.to} className="min-w-0">
                            <Link
                                to={to}
                                aria-current={active ? 'page' : undefined}
                                className={cn(
                                    'flex h-full min-h-11 flex-col',
                                    'items-center justify-start gap-1',
                                    'rounded-md px-1 pt-2',
                                    'text-xs font-medium',
                                    'transition-colors motion-reduce:transition-none',

                                    // Default
                                    'text-muted-foreground',

                                    // Interaction
                                    'hover:bg-background',

                                    // Active
                                    active && 'text-primary-border hover:bg-primary-background',
                                )}
                            >
                                <Icon className="size-6" strokeWidth="1.5" aria-hidden="true" />

                                <span className="truncate">{item.name}</span>
                            </Link>
                        </li>
                    )
                })}
            </ul>
        </nav>
    )
}
