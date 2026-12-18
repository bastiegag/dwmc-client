import type { ReactNode } from 'react'

import { cn } from '@/lib/utils'

import {
    Drawer,
    DrawerContent,
    DrawerDescription,
    DrawerHeader,
    DrawerHeaderClose,
    DrawerTitle,
} from './Drawer'

export type FormDrawerProps = {
    open: boolean
    onOpenChange: (open: boolean) => void
    title: ReactNode
    description?: ReactNode
    closeLabel?: string
    preventClose?: boolean
    fullScreen?: boolean
    className?: string
    children: ReactNode
}

export const FormDrawer = ({
    open,
    onOpenChange,
    title,
    description,
    closeLabel = 'Close form',
    preventClose = false,
    fullScreen = false,
    className,
    children,
}: FormDrawerProps) => (
    <Drawer open={open} onOpenChange={onOpenChange} preventClose={preventClose}>
        <DrawerContent fullScreen={fullScreen} className={cn('overflow-hidden', className)}>
            <DrawerHeader>
                <DrawerTitle>{title}</DrawerTitle>
                {description ? (
                    <DrawerDescription className="sr-only">{description}</DrawerDescription>
                ) : null}
                <DrawerHeaderClose label={closeLabel} disabled={preventClose} />
            </DrawerHeader>
            {children}
        </DrawerContent>
    </Drawer>
)
