import { Link, NavLink, useLocation } from 'react-router-dom'

import { LayoutDashboard, ReceiptText, Target, WalletCards } from 'lucide-react'

import { cn } from '@/lib/utils'
import { useSelectedMonth } from '@/shared/month'

import { Logo } from './Logo'
import { getSearchWithoutPage } from './navigation-utils'

const navigation = [
    {
        name: 'Dashboard',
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

export const DesktopSidebar = () => {
    const { month } = useSelectedMonth()
    const location = useLocation()
    const transactionSearch = location.pathname.startsWith('/transactions')
        ? getSearchWithoutPage(location.search)
        : ''

    return (
        <aside
            data-testid="desktop-sidebar"
            className={cn(
                'fixed inset-y-0 left-0 z-40',
                'hidden w-64 flex-col',
                'border-r border-border bg-background',
                'lg:flex',
            )}
        >
            <div className="flex h-16 shrink-0 items-center px-6">
                <Link
                    to="/dashboard"
                    aria-label="DWMC — Home"
                    className={cn(
                        'flex items-center gap-3 rounded-md',
                        'text-lg font-bold',
                        'focus-visible:outline-none',
                        'focus-visible:ring-2 focus-visible:ring-ring',
                        'focus-visible:ring-offset-2',
                        'focus-visible:ring-offset-background',
                    )}
                >
                    <Logo className="size-8 shrink-0 text-primary" />
                    <span>DWMC</span>
                </Link>
            </div>

            <nav aria-label="Main navigation" className="min-h-0 flex-1 overflow-y-auto px-4 py-4">
                <ul className="space-y-1">
                    {navigation.map((item) => {
                        const Icon = item.icon
                        const to =
                            item.to === '/budgets'
                                ? {
                                      pathname: item.to,
                                      search: `?month=${encodeURIComponent(month)}`,
                                  }
                                : item.to === '/transactions'
                                  ? { pathname: item.to, search: transactionSearch }
                                  : item.to

                        return (
                            <li key={item.to}>
                                <NavLink
                                    to={to}
                                    end={'matchPrefix' in item ? !item.matchPrefix : true}
                                    className={({ isActive }) =>
                                        cn(
                                            'group flex min-h-11 items-center gap-3',
                                            'rounded-md px-3 py-2',
                                            'text-sm font-medium',
                                            'transition-colors motion-reduce:transition-none',

                                            'focus-visible:outline-none',
                                            'focus-visible:ring-2',
                                            'focus-visible:ring-ring',
                                            'focus-visible:ring-offset-2',
                                            'focus-visible:ring-offset-background',

                                            isActive
                                                ? 'bg-accent text-accent-foreground'
                                                : cn(
                                                      'text-muted-foreground',
                                                      'hover:bg-accent',
                                                      'hover:text-accent-foreground',
                                                  ),
                                        )
                                    }
                                >
                                    {({ isActive }) => (
                                        <>
                                            <Icon
                                                className={cn(
                                                    'size-5 shrink-0',
                                                    isActive && 'text-primary-border',
                                                )}
                                                strokeWidth={isActive ? 2.5 : 2}
                                                aria-hidden="true"
                                            />

                                            <span>{item.name}</span>
                                        </>
                                    )}
                                </NavLink>
                            </li>
                        )
                    })}
                </ul>
            </nav>
        </aside>
    )
}
