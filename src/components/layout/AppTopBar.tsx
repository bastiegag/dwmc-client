import { Link } from 'react-router-dom'

import { Stack } from '@/components/ui'

import { AppMenuDrawer } from './AppMenuDrawer'
import { Logo } from './Logo'
import { ThemeToggle } from './ThemeToggle'

export interface AppTopBarProps {
    onLogout: () => void | Promise<void>
    isLoggingOut?: boolean
}

export const AppTopBar = ({ onLogout, isLoggingOut = false }: AppTopBarProps) => {
    return (
        <header className="bg-primary py-2 px-4 text-primary-foreground">
            <Stack direction="horizontal" gap={4} align="center" justify="between">
                <Link
                    to="/dashboard"
                    aria-label="Dude, where's my cash? — Home"
                    className="flex min-w-0 flex-1 items-center"
                >
                    <Logo className="size-6 shrink-0 mr-2" />

                    <span className="truncate text-sm sm:text-base">Dude, where's my cash?</span>
                </Link>

                <Stack direction="horizontal" gap={1} align="center">
                    <ThemeToggle />
                    <AppMenuDrawer onLogout={onLogout} isLoggingOut={isLoggingOut} />
                </Stack>
            </Stack>
        </header>
    )
}
