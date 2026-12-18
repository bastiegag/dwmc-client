import { useContext } from 'react'
import { Outlet, useLocation } from 'react-router-dom'

import {
    AppBottomNavigation,
    AppTopBar,
    ContextualFloatingActionButton,
    DesktopSidebar,
    SectionNavigation,
    SkipLink,
} from '@/components/layout'

import { useLogout } from '@/features/auth'
import { getTransactionNavigationSearch } from '@/features/transactions/navigation'

import { cn } from '@/lib/utils'
import { PrimaryActionContext, PrimaryActionProvider } from '@/shared/primary-action'

const AppMain = ({ hasSectionNavigation }: { hasSectionNavigation: boolean }) => {
    const primaryAction = useContext(PrimaryActionContext)
    const hasContextualAction = Boolean(
        primaryAction?.action && primaryAction.action.isVisible !== false,
    )

    return (
        <main
            id="main-content"
            tabIndex={-1}
            className={cn(
                'flex-1 px-4 sm:px-6 lg:px-8 lg:pb-8',
                hasSectionNavigation ? 'pt-4' : 'pt-6 lg:pt-8',
                hasContextualAction
                    ? 'pb-[calc(11rem+env(safe-area-inset-bottom))]'
                    : 'pb-[calc(6rem+1.5rem+env(safe-area-inset-bottom))]',
            )}
        >
            <Outlet />
        </main>
    )
}

const getSectionNavigation = (pathname: string, search: string) => {
    if (pathname === '/transactions' || pathname === '/transactions/list') {
        const transactionSearch = getTransactionNavigationSearch(search)
        return {
            ariaLabel: 'Transactions views',
            items: [
                {
                    name: 'Overview',
                    to: { pathname: '/transactions', search: transactionSearch },
                },
                {
                    name: 'History',
                    to: { pathname: '/transactions/list', search: transactionSearch },
                },
            ],
        }
    }

    if (pathname === '/budgets' || pathname === '/budgets/remaining') {
        return {
            ariaLabel: 'Budget views',
            items: [
                { name: 'Plan', to: { pathname: '/budgets', search } },
                { name: 'Remaining', to: { pathname: '/budgets/remaining', search } },
            ],
        }
    }

    return null
}

export const AppLayout = () => {
    const { logout, isPending: isLoggingOut } = useLogout()
    const { pathname, search } = useLocation()

    const sectionNavigation = getSectionNavigation(pathname, search)
    return (
        <>
            <SkipLink />
            <DesktopSidebar />

            <PrimaryActionProvider>
                <div className="flex min-h-dvh flex-col lg:pl-64">
                    <AppTopBar onLogout={logout} isLoggingOut={isLoggingOut} />

                    {sectionNavigation ? (
                        <SectionNavigation
                            ariaLabel={sectionNavigation.ariaLabel}
                            items={sectionNavigation.items}
                        />
                    ) : null}

                    <AppMain hasSectionNavigation={sectionNavigation !== null} />
                </div>

                <AppBottomNavigation />
                <ContextualFloatingActionButton />
            </PrimaryActionProvider>
        </>
    )
}
