import {
    type ComponentPropsWithoutRef,
    type ComponentRef,
    createContext,
    forwardRef,
    type HTMLAttributes,
    type PointerEvent as ReactPointerEvent,
    useCallback,
    useContext,
    useEffect,
    useRef,
    useState,
} from 'react'

import { Dialog as DialogPrimitive, type DialogPopupState } from '@base-ui/react/dialog'
import { X } from 'lucide-react'

import { Button } from '@/components/ui/actions/Button'

import { cn } from '@/lib/utils'

type DrawerRootProps = ComponentPropsWithoutRef<typeof DialogPrimitive.Root>
type DrawerActionsRef = NonNullable<DrawerRootProps['actionsRef']>
type DrawerActions = DrawerActionsRef['current']

export type DrawerProps = DrawerRootProps & {
    preventClose?: boolean
}

const DrawerActionsContext = createContext<DrawerActionsRef | null>(null)
const NestedDrawerContext = createContext(false)

export const Drawer = ({
    actionsRef,
    onOpenChange,
    preventClose = false,
    ...props
}: DrawerProps) => {
    const internalActionsRef = useRef<DrawerActions>(null)
    const rootActionsRef = actionsRef ?? internalActionsRef

    return (
        <DrawerActionsContext.Provider value={rootActionsRef}>
            <DialogPrimitive.Root
                {...props}
                actionsRef={rootActionsRef}
                onOpenChange={(open, eventDetails) => {
                    if (!open && preventClose) {
                        eventDetails.cancel()
                        return
                    }

                    onOpenChange?.(open, eventDetails)
                }}
            />
        </DrawerActionsContext.Provider>
    )
}

export const DrawerTrigger = DialogPrimitive.Trigger
export const DrawerClose = DialogPrimitive.Close
export const DrawerPortal = DialogPrimitive.Portal

// Base UI omits nested backdrops by default, so Drawer forces them into the shared portal stack.
export const DrawerOverlay = forwardRef<
    ComponentRef<typeof DialogPrimitive.Backdrop>,
    ComponentPropsWithoutRef<typeof DialogPrimitive.Backdrop>
>(({ className, forceRender = true, ...props }, ref) => (
    <DialogPrimitive.Backdrop
        {...props}
        ref={ref}
        forceRender={forceRender}
        className={cn(
            'fixed inset-0 z-50 bg-black/50',
            'transition-opacity duration-300',
            'data-starting-style:opacity-0',
            'data-ending-style:opacity-0',
            'motion-reduce:transition-none',
            className,
        )}
    />
))

DrawerOverlay.displayName = 'DrawerOverlay'

export interface DrawerContentProps extends ComponentPropsWithoutRef<typeof DialogPrimitive.Popup> {
    fullScreen?: boolean
}

type PointerGesture = {
    pointerId: number
    startX: number
    startY: number
    startedAt: number
    axisLocked: boolean
    canceled: boolean
}

export const DrawerContent = forwardRef<
    ComponentRef<typeof DialogPrimitive.Popup>,
    DrawerContentProps
>(({ className, children, fullScreen = false, onPointerDown, style, ...props }, ref) => {
    const rootActionsRef = useContext(DrawerActionsContext)
    const isNested = useContext(NestedDrawerContext)
    const popupRef = useRef<ComponentRef<typeof DialogPrimitive.Popup>>(null)
    const gestureRef = useRef<PointerGesture | null>(null)
    const removeGestureListenersRef = useRef<(() => void) | null>(null)
    const [dragDistance, setDragDistance] = useState(0)
    const [isDragging, setIsDragging] = useState(false)

    const setPopupRef = useCallback(
        (node: ComponentRef<typeof DialogPrimitive.Popup> | null) => {
            popupRef.current = node

            if (typeof ref === 'function') {
                ref(node)
            } else if (ref) {
                ref.current = node
            }
        },
        [ref],
    )

    useEffect(
        () => () => {
            removeGestureListenersRef.current?.()
        },
        [],
    )

    const handlePointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
        if (
            !event.isPrimary ||
            event.button !== 0 ||
            (window.getSelection && !window.getSelection()?.isCollapsed)
        ) {
            return
        }

        if (!(event.target instanceof Element)) {
            return
        }
        if (event.target.closest('button')) return
        const targetDialog = event.target.closest('[role="dialog"]')
        if (targetDialog && targetDialog !== popupRef.current) return
        const handle = event.target.closest('[data-drawer-handle]')
        if (
            !handle ||
            !popupRef.current?.contains(handle) ||
            handle.closest('[role="dialog"]') !== popupRef.current
        )
            return

        event.stopPropagation()
        event.nativeEvent.stopImmediatePropagation()

        if (gestureRef.current) return

        const gesture: PointerGesture = {
            pointerId: event.pointerId,
            startX: event.clientX,
            startY: event.clientY,
            startedAt: event.timeStamp,
            axisLocked: false,
            canceled: false,
        }
        gestureRef.current = gesture
        setDragDistance(0)
        setIsDragging(true)

        const handleMove = (moveEvent: PointerEvent) => {
            const activeGesture = gestureRef.current
            if (!activeGesture || moveEvent.pointerId !== activeGesture.pointerId) return

            const deltaX = moveEvent.clientX - activeGesture.startX
            const deltaY = moveEvent.clientY - activeGesture.startY

            if (!activeGesture.axisLocked && Math.max(Math.abs(deltaX), Math.abs(deltaY)) >= 6) {
                activeGesture.axisLocked = true
                activeGesture.canceled = Math.abs(deltaX) > Math.abs(deltaY)
            }

            if (activeGesture.canceled || !activeGesture.axisLocked) return
            setDragDistance(Math.max(0, deltaY))
        }

        let removeListeners = () => {}

        const handleEnd = (endEvent: PointerEvent) => {
            const activeGesture = gestureRef.current
            if (!activeGesture || endEvent.pointerId !== activeGesture.pointerId) return

            const deltaX = endEvent.clientX - activeGesture.startX
            const deltaY = endEvent.clientY - activeGesture.startY
            const elapsed = Math.max(endEvent.timeStamp - activeGesture.startedAt, 1)
            const velocity = deltaY / elapsed
            const dismissDistance = Math.max(
                100,
                Math.min(160, (popupRef.current?.clientHeight ?? 480) * 0.25),
            )
            const shouldDismiss =
                !activeGesture.canceled &&
                deltaY > 0 &&
                Math.abs(deltaX) <= Math.abs(deltaY) &&
                (deltaY >= dismissDistance || (deltaY >= 36 && velocity >= 0.6))

            removeListeners()
            removeGestureListenersRef.current = null
            gestureRef.current = null
            setDragDistance(0)
            setIsDragging(false)

            if (shouldDismiss) {
                window.setTimeout(() => {
                    const closeButton =
                        popupRef.current?.querySelector<HTMLElement>('[data-drawer-close]')
                    if (closeButton) {
                        closeButton.click()
                    } else {
                        rootActionsRef?.current?.close()
                    }
                }, 0)
            }
        }

        const handleCancel = (cancelEvent: PointerEvent) => {
            if (cancelEvent.pointerId !== gesture.pointerId) return
            removeListeners()
            removeGestureListenersRef.current = null
            gestureRef.current = null
            setDragDistance(0)
            setIsDragging(false)
        }

        removeListeners = () => {
            document.removeEventListener('pointermove', handleMove)
            document.removeEventListener('pointerup', handleEnd)
            document.removeEventListener('pointercancel', handleCancel)
        }

        document.addEventListener('pointermove', handleMove)
        document.addEventListener('pointerup', handleEnd)
        document.addEventListener('pointercancel', handleCancel)
        removeGestureListenersRef.current = removeListeners
    }

    const popupStyle =
        dragDistance > 0 || isDragging
            ? (state: DialogPopupState) => {
                  const resolvedStyle = typeof style === 'function' ? style(state) : style
                  return {
                      ...resolvedStyle,
                      ...(dragDistance > 0 ? { transform: `translateY(${dragDistance}px)` } : {}),
                      ...(isDragging ? { transitionDuration: '0ms' } : {}),
                  }
              }
            : style

    return (
        <DrawerPortal>
            <DrawerOverlay className={isNested ? 'bg-black/35' : undefined} />

            <DialogPrimitive.Popup
                {...props}
                ref={setPopupRef}
                onPointerDown={(event) => {
                    onPointerDown?.(event)
                    if (!event.defaultPrevented) handlePointerDown(event)
                }}
                style={popupStyle}
                className={cn(
                    'fixed inset-x-0 bottom-0 z-50',
                    'flex max-h-[90dvh] min-h-0 flex-col overflow-y-auto overscroll-contain',
                    'rounded-t-2xl border border-border bg-card p-6 shadow-lg',
                    'pb-[max(1.5rem,env(safe-area-inset-bottom))]',
                    'outline-none',
                    'transition-[translate,transform,opacity] duration-300 ease-out',
                    'data-starting-style:translate-y-full',
                    'data-ending-style:translate-y-full',
                    'lg:inset-x-auto lg:bottom-auto lg:left-1/2 lg:top-1/2',
                    'lg:w-[calc(100%-2rem)] lg:max-w-lg lg:max-h-[calc(100dvh-2rem)] lg:rounded-xl',
                    'lg:[transform:translate(-50%,-50%)]',
                    'lg:data-starting-style:translate-y-0 lg:data-ending-style:translate-y-0',
                    'lg:data-starting-style:[transform:translate(-50%,-50%)_scale(0.95)]',
                    'lg:data-ending-style:[transform:translate(-50%,-50%)_scale(0.95)]',
                    'lg:data-starting-style:opacity-0 lg:data-ending-style:opacity-0',
                    'motion-reduce:transition-none',
                    fullScreen &&
                        'h-[100dvh] max-h-[100dvh] pt-[max(1.5rem,env(safe-area-inset-top))] lg:h-auto lg:max-h-[calc(100dvh-2rem)]',
                    className,
                )}
            >
                <NestedDrawerContext.Provider value>{children}</NestedDrawerContext.Provider>
            </DialogPrimitive.Popup>
        </DrawerPortal>
    )
})

DrawerContent.displayName = 'DrawerContent'

export const DrawerHandle = ({ className, ...props }: HTMLAttributes<HTMLDivElement>) => (
    <div
        {...props}
        aria-hidden="true"
        data-drawer-handle=""
        className={cn(
            'mx-auto mb-4 mt-1 flex h-5 w-12 shrink-0 items-center justify-center',
            'cursor-grab touch-none select-none active:cursor-grabbing lg:hidden',
            className,
        )}
    >
        <span className="h-1 w-10 rounded-full bg-muted-foreground/40" />
    </div>
)

DrawerHandle.displayName = 'DrawerHandle'

export const DrawerHeader = ({ className, ...props }: HTMLAttributes<HTMLDivElement>) => (
    <div
        className={cn(
            'relative flex min-h-11 shrink-0 items-center justify-center px-11 text-center',
            className,
        )}
        {...props}
    />
)

DrawerHeader.displayName = 'DrawerHeader'

export type DrawerHeaderCloseProps = {
    label: string
    disabled?: boolean
}

export const DrawerHeaderClose = ({ label, disabled = false }: DrawerHeaderCloseProps) => (
    <DrawerClose
        render={
            <Button
                type="button"
                data-drawer-close=""
                variant="link"
                color="default"
                icon
                className="absolute right-0 top-1/2 size-11 min-h-11 -translate-y-1/2 rounded-md"
                disabled={disabled}
                aria-label={label}
                onClick={(event) => event.stopPropagation()}
            />
        }
    >
        <X aria-hidden="true" />
    </DrawerClose>
)

DrawerHeaderClose.displayName = 'DrawerHeaderClose'

export const DrawerBody = ({ className, ...props }: HTMLAttributes<HTMLDivElement>) => (
    <div
        className={cn('min-h-0 flex-1 overflow-y-auto overscroll-contain', className)}
        {...props}
    />
)

DrawerBody.displayName = 'DrawerBody'

export const DrawerFooter = ({ className, ...props }: HTMLAttributes<HTMLDivElement>) => (
    <div
        className={cn(
            'sticky bottom-0 mt-4 flex shrink-0 flex-col-reverse gap-2 border-t border-border/60 bg-card pt-4',
            'sm:flex-row sm:justify-end',
            className,
        )}
        {...props}
    />
)

DrawerFooter.displayName = 'DrawerFooter'

export const DrawerTitle = forwardRef<
    ComponentRef<typeof DialogPrimitive.Title>,
    ComponentPropsWithoutRef<typeof DialogPrimitive.Title>
>(({ className, ...props }, ref) => (
    <DialogPrimitive.Title
        {...props}
        ref={ref}
        className={cn(
            'min-w-0 max-w-full cursor-grab select-none truncate text-lg font-semibold text-foreground active:cursor-grabbing',
            className,
        )}
        data-drawer-handle=""
    />
))

DrawerTitle.displayName = 'DrawerTitle'

export const DrawerDescription = forwardRef<
    ComponentRef<typeof DialogPrimitive.Description>,
    ComponentPropsWithoutRef<typeof DialogPrimitive.Description>
>(({ className, ...props }, ref) => (
    <DialogPrimitive.Description
        {...props}
        ref={ref}
        className={cn('text-sm leading-relaxed text-muted-foreground', className)}
    />
))

DrawerDescription.displayName = 'DrawerDescription'
