import { useRef, useState } from 'react'
import { Link } from 'react-router-dom'

import { ChevronRight, LogOut, Menu, Settings, Tags, UserRound } from 'lucide-react'

import { Button } from '@/components/ui'
import {
    Drawer,
    DrawerBody,
    DrawerContent,
    DrawerHeader,
    DrawerHeaderClose,
    DrawerTitle,
    DrawerTrigger,
} from '@/components/ui/overlays'

const menuLinks = [
    { label: 'Categories', to: '/categories', icon: Tags },
    { label: 'Profile', to: '/tools/profile', icon: UserRound },
    { label: 'Settings', to: '/tools/settings', icon: Settings },
] as const

export interface AppMenuDrawerProps {
    onLogout: () => void | Promise<void>
    isLoggingOut?: boolean
}

export const AppMenuDrawer = ({ onLogout, isLoggingOut = false }: AppMenuDrawerProps) => {
    const [open, setOpen] = useState(false)
    const [logoutStarted, setLogoutStarted] = useState(false)
    const logoutInFlight = useRef(false)
    const logoutPending = isLoggingOut || logoutStarted

    const handleLogout = async () => {
        if (logoutPending || logoutInFlight.current) return

        logoutInFlight.current = true
        setLogoutStarted(true)

        try {
            await onLogout()
            setOpen(false)
        } catch {
            // useLogout reports failures through its error toast; keep the menu open for retry.
        } finally {
            logoutInFlight.current = false
            setLogoutStarted(false)
        }
    }

    return (
        <Drawer open={open} onOpenChange={setOpen}>
            <DrawerTrigger
                render={
                    <Button
                        type="button"
                        variant="link"
                        color="theme"
                        icon
                        aria-label="Open menu"
                        className="size-11 min-h-11 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-primary"
                    >
                        <Menu aria-hidden="true" />
                    </Button>
                }
            />

            <DrawerContent>
                <DrawerHeader>
                    <DrawerTitle>Menu</DrawerTitle>
                    <DrawerHeaderClose label="Close menu" />
                </DrawerHeader>

                <DrawerBody className="pt-4">
                    <nav aria-label="Menu">
                        <ul className="space-y-1">
                            {menuLinks.map(({ label, to, icon: Icon }) => (
                                <li key={to}>
                                    <Link
                                        to={to}
                                        onClick={() => setOpen(false)}
                                        className="group flex min-h-12 items-center gap-3 rounded-md px-3 py-2 text-sm font-medium text-foreground transition-colors hover:bg-accent hover:text-accent-foreground active:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-card motion-reduce:transition-none"
                                    >
                                        <Icon className="size-5 shrink-0" aria-hidden="true" />
                                        <span className="flex-1">{label}</span>
                                        <ChevronRight
                                            className="size-4 shrink-0 text-muted-foreground"
                                            aria-hidden="true"
                                        />
                                    </Link>
                                </li>
                            ))}
                            <li>
                                <hr className="my-3 border-border" />
                            </li>
                            <li>
                                <Button
                                    type="button"
                                    variant="link"
                                    color="destructive"
                                    isLoading={logoutPending}
                                    loadingText="Logging out..."
                                    disabled={logoutPending}
                                    onClick={() => void handleLogout()}
                                    className="min-h-12 w-full justify-start rounded-md px-3 py-2 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-card"
                                >
                                    <LogOut aria-hidden="true" />
                                    <span>Logout</span>
                                </Button>
                            </li>
                        </ul>
                    </nav>
                </DrawerBody>
            </DrawerContent>
        </Drawer>
    )
}
