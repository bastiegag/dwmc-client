import { useState } from 'react'

import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, fireEvent, userEvent, waitFor, within } from 'storybook/test'

import { Button, Input, Label } from '@/components/ui'

import {
    Drawer,
    DrawerBody,
    DrawerClose,
    DrawerContent,
    DrawerDescription,
    DrawerFooter,
    DrawerHeader,
    DrawerTitle,
    DrawerTrigger,
} from './Drawer'

const meta = {
    title: 'Design System/Primitives/Overlays/Drawer',
    component: Drawer,
    tags: ['autodocs'],
    parameters: {
        docs: {
            description: {
                component: [
                    'Use Drawer for mobile-first secondary tasks that benefit from a bottom-up surface. On desktop the same Base UI dialog instance is centered, so resizing does not replace the mounted form or create another focus trap.',
                    'Use Dialog for conventional centered modal workflows and ConfirmDialog for destructive confirmation. Drawer is not a replacement for existing dialogs unless a feature is explicitly migrated.',
                    'The title is the optional pointer swipe dismissal surface; content scrolls normally. A short downward drag returns to rest, while a longer or sufficiently fast downward drag requests close.',
                    'Pass `preventClose` while an operation is pending or unsaved work must be protected. It cancels swipe, Escape, close-button, and backdrop dismissal until the prop is removed. Nested drawers force-render Base UI backdrops; nested portal order places the child backdrop above the parent popup and below the child popup. Base UI manages focus trapping, Escape priority, and focus restoration.',
                    'The mobile surface animates its vertical translate and the desktop surface animates scale/opacity. The transitions respect the operating system reduced-motion preference.',
                    'Always provide DrawerTitle, an accessible close control, and explicit actions. The handle is decorative and never the only way to dismiss the drawer.',
                ].join('\\n\\n'),
            },
        },
    },
} satisfies Meta<typeof Drawer>

export default meta
type Story = StoryObj<typeof meta>

const DrawerExample = ({
    title = 'Mobile panel',
    description = 'Secondary content for small screens.',
    fullScreen = false,
    preventClose = false,
    longContent = false,
}: {
    title?: string
    description?: string
    fullScreen?: boolean
    preventClose?: boolean
    longContent?: boolean
}) => {
    const [dismissalBlocked, setDismissalBlocked] = useState(preventClose)

    return (
        <Drawer preventClose={dismissalBlocked}>
            <DrawerTrigger render={<Button />}>Open drawer</DrawerTrigger>
            <DrawerContent fullScreen={fullScreen}>
                <DrawerHeader>
                    <DrawerTitle>{title}</DrawerTitle>
                    <DrawerDescription>{description}</DrawerDescription>
                </DrawerHeader>
                <DrawerBody className="space-y-3 py-4">
                    {longContent ? (
                        <ul className="space-y-3">
                            {Array.from({ length: 18 }, (_, index) => (
                                <li
                                    key={index}
                                    className="rounded-lg border border-border p-3 text-sm"
                                >
                                    Scrollable drawer item {index + 1}
                                </li>
                            ))}
                        </ul>
                    ) : (
                        <p className="text-sm text-muted-foreground">
                            The drawer adapts its presentation without replacing its modal state.
                        </p>
                    )}
                    {preventClose ? (
                        <Button
                            type="button"
                            variant="outlined"
                            onClick={() => setDismissalBlocked((blocked) => !blocked)}
                        >
                            {dismissalBlocked ? 'Allow dismissal' : 'Prevent dismissal'}
                        </Button>
                    ) : null}
                </DrawerBody>
                <DrawerFooter>
                    <DrawerClose render={<Button variant="outlined" />}>Close</DrawerClose>
                    <Button type="button">Continue</Button>
                </DrawerFooter>
            </DrawerContent>
        </Drawer>
    )
}

const FormDrawer = () => (
    <Drawer>
        <DrawerTrigger render={<Button />}>Add transaction</DrawerTrigger>
        <DrawerContent>
            <DrawerHeader>
                <DrawerTitle>Add transaction</DrawerTitle>
                <DrawerDescription>Enter the payee and amount.</DrawerDescription>
            </DrawerHeader>
            <DrawerBody className="space-y-4 py-4">
                <div className="space-y-1.5">
                    <Label htmlFor="drawer-payee">Payee</Label>
                    <Input id="drawer-payee" placeholder="Grocery store" />
                </div>
                <div className="space-y-1.5">
                    <Label htmlFor="drawer-amount">Amount</Label>
                    <Input id="drawer-amount" inputMode="decimal" placeholder="0.00" />
                </div>
            </DrawerBody>
            <DrawerFooter>
                <DrawerClose render={<Button variant="outlined" />}>Cancel</DrawerClose>
                <Button type="button">Save</Button>
            </DrawerFooter>
        </DrawerContent>
    </Drawer>
)

const NestedDrawerExample = () => {
    const [childOpen, setChildOpen] = useState(false)

    return (
        <Drawer defaultOpen>
            <DrawerContent fullScreen>
                <DrawerHeader>
                    <DrawerTitle>Transaction</DrawerTitle>
                    <DrawerDescription>The parent form remains mounted.</DrawerDescription>
                </DrawerHeader>
                <DrawerBody className="space-y-4 py-4">
                    <div className="space-y-1.5">
                        <Label htmlFor="parent-note">Note</Label>
                        <Input id="parent-note" defaultValue="Keep my draft" />
                    </div>
                    <Drawer open={childOpen} onOpenChange={setChildOpen}>
                        <DrawerTrigger render={<Button variant="outlined" />}>
                            Choose category
                        </DrawerTrigger>
                        <DrawerContent>
                            <DrawerHeader>
                                <DrawerTitle>Choose category</DrawerTitle>
                                <DrawerDescription>
                                    This nested drawer is managed by Base UI.
                                </DrawerDescription>
                            </DrawerHeader>
                            <DrawerBody className="space-y-2 py-4">
                                {[
                                    'Groceries',
                                    'Transport',
                                    'Dining',
                                    'Utilities',
                                    'Health',
                                    'Clothing',
                                    'Entertainment',
                                    'Travel',
                                    'Education',
                                    'Personal care',
                                    'Gifts',
                                    'Other',
                                ].map((category) => (
                                    <Button key={category} variant="outlined" className="w-full">
                                        {category}
                                    </Button>
                                ))}
                            </DrawerBody>
                            <DrawerFooter>
                                <DrawerClose render={<Button variant="outlined" />}>
                                    Cancel
                                </DrawerClose>
                            </DrawerFooter>
                        </DrawerContent>
                    </Drawer>
                </DrawerBody>
                <DrawerFooter>
                    <DrawerClose render={<Button variant="outlined" />}>Close form</DrawerClose>
                    <Button type="button">Save transaction</Button>
                </DrawerFooter>
            </DrawerContent>
        </Drawer>
    )
}

export const Default: Story = {
    render: () => <DrawerExample />,
}

export const ShortContent: Story = {
    render: () => <DrawerExample title="Quick action" description="A compact drawer." />,
}

export const LongScrollableContent: Story = {
    render: () => <DrawerExample longContent />,
    globals: { viewport: { value: 'smallMobile', isRotated: false } },
}

export const NearlyFullScreen: Story = {
    render: () => <DrawerExample fullScreen longContent title="Select a category" />,
    globals: { viewport: { value: 'smallMobile', isRotated: false } },
}

export const PersistentFooter: Story = {
    render: () => <DrawerExample longContent title="Actions remain visible" />,
    globals: { viewport: { value: 'smallMobile', isRotated: false } },
}

export const FormControls: Story = {
    render: () => <FormDrawer />,
}

export const SwipeFollowsFinger: Story = {
    render: () => <DrawerExample title="Swipe panel" />,
    globals: { viewport: { value: 'smallMobile', isRotated: false } },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement.ownerDocument.body)
        await userEvent.click(canvas.getByRole('button', { name: 'Open drawer' }))
        const dialog = await canvas.findByRole('dialog', { name: 'Swipe panel' })
        const handle = canvas.getByRole('heading', { name: 'Swipe panel' })
        const rect = handle.getBoundingClientRect()
        const startX = rect.left + rect.width / 2
        const startY = rect.top + rect.height / 2

        fireEvent.pointerDown(handle, {
            pointerId: 1,
            isPrimary: true,
            button: 0,
            clientX: startX,
            clientY: startY,
        })
        fireEvent.pointerMove(document.body, {
            pointerId: 1,
            clientX: startX,
            clientY: startY + 80,
        })
        await expect(dialog.style.transform).toBe('translateY(80px)')
        fireEvent.pointerMove(document.body, {
            pointerId: 1,
            clientX: startX,
            clientY: startY + 140,
        })
        fireEvent.pointerUp(document.body, {
            pointerId: 1,
            clientX: startX,
            clientY: startY + 140,
        })
        await waitFor(() => expect(dialog).not.toHaveAttribute('data-open'))
    },
}

export const BelowThresholdReturnsToRest: Story = {
    render: () => <DrawerExample title="Short swipe" />,
    globals: { viewport: { value: 'smallMobile', isRotated: false } },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement.ownerDocument.body)
        await userEvent.click(canvas.getByRole('button', { name: 'Open drawer' }))
        const dialog = await canvas.findByRole('dialog', { name: 'Short swipe' })
        const handle = canvas.getByRole('heading', { name: 'Short swipe' })
        const rect = handle.getBoundingClientRect()
        const startX = rect.left + rect.width / 2
        const startY = rect.top + rect.height / 2

        fireEvent.pointerDown(handle, {
            pointerId: 1,
            isPrimary: true,
            button: 0,
            clientX: startX,
            clientY: startY,
        })
        fireEvent.pointerMove(document.body, {
            pointerId: 1,
            clientX: startX,
            clientY: startY + 20,
        })
        await expect(dialog.style.transform).toBe('translateY(20px)')
        fireEvent.pointerUp(document.body, {
            pointerId: 1,
            clientX: startX,
            clientY: startY + 20,
        })

        await expect(dialog).toBeVisible()
        await waitFor(() => expect(dialog.style.transform).not.toBe('translateY(20px)'))
    },
}

export const DismissalPrevented: Story = {
    render: () => <DrawerExample title="Protected form" preventClose />,
    globals: { viewport: { value: 'smallMobile', isRotated: false } },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement.ownerDocument.body)
        await userEvent.click(canvas.getByRole('button', { name: 'Open drawer' }))
        const dialog = await canvas.findByRole('dialog', { name: 'Protected form' })
        const handle = canvas.getByRole('heading', { name: 'Protected form' })
        const rect = handle.getBoundingClientRect()
        const startX = rect.left + rect.width / 2
        const startY = rect.top + rect.height / 2

        fireEvent.pointerDown(handle, {
            pointerId: 1,
            isPrimary: true,
            button: 0,
            clientX: startX,
            clientY: startY,
        })
        fireEvent.pointerMove(document.body, {
            pointerId: 1,
            clientX: startX,
            clientY: startY + 180,
        })
        fireEvent.pointerUp(document.body, {
            pointerId: 1,
            clientX: startX,
            clientY: startY + 180,
        })

        await expect(dialog).toBeVisible()
        await expect(dialog.style.transform).not.toBe('translateY(180px)')
    },
}

export const NestedDrawers: Story = {
    render: () => <NestedDrawerExample />,
    globals: { viewport: { value: 'smallMobile', isRotated: false } },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement.ownerDocument.body)
        const parentField = canvas.getByRole('textbox', { name: 'Note' })
        await userEvent.clear(parentField)
        await userEvent.type(parentField, 'Unsaved parent value')
        const parent = canvas.getByRole('dialog', { name: 'Transaction' })
        const childTrigger = canvas.getByRole('button', { name: 'Choose category' })
        await userEvent.click(childTrigger)

        const child = await canvas.findByRole('dialog', { name: 'Choose category' })
        await expect(within(child).getByRole('heading', { name: 'Choose category' })).toBeVisible()
        const document = canvasElement.ownerDocument
        const backdrops = Array.from(document.querySelectorAll('[role="presentation"][data-open]'))
        expect(backdrops).toHaveLength(2)
        const childBackdrop = backdrops[1]
        if (!childBackdrop) throw new Error('The nested drawer backdrop was not rendered.')
        const parentBounds = parent.getBoundingClientRect()
        const childBounds = child.getBoundingClientRect()
        const backdropPoint = {
            x: parentBounds.left + parentBounds.width / 2,
            y: childBounds.top - 1,
        }
        expect(backdropPoint.y).toBeGreaterThan(parentBounds.top)
        expect(document.elementFromPoint(backdropPoint.x, backdropPoint.y)).toBe(childBackdrop)
        await userEvent.click(childBackdrop)
        await waitFor(() => expect(child).not.toHaveAttribute('data-open'))
        await expect(parent).toBeVisible()
        await expect(parentField).toHaveValue('Unsaved parent value')
        await waitFor(() => expect(childTrigger).toHaveFocus())

        await userEvent.click(childTrigger)
        const escapeChild = await canvas.findByRole('dialog', { name: 'Choose category' })
        await userEvent.keyboard('{Escape}')
        await waitFor(() => expect(escapeChild).not.toHaveAttribute('data-open'))
        await expect(parent).toBeVisible()
        await expect(parentField).toHaveValue('Unsaved parent value')
        await waitFor(() => expect(childTrigger).toHaveFocus())

        await userEvent.click(childTrigger)
        const reopenedChild = await canvas.findByRole('dialog', { name: 'Choose category' })
        const reopenedHandle = within(reopenedChild).getByRole('heading', {
            name: 'Choose category',
        })
        const rect = reopenedHandle.getBoundingClientRect()
        const startX = rect.left + rect.width / 2
        const startY = rect.top + rect.height / 2
        fireEvent.pointerDown(reopenedHandle, {
            pointerId: 1,
            isPrimary: true,
            button: 0,
            clientX: startX,
            clientY: startY,
        })
        fireEvent.pointerMove(document.body, {
            pointerId: 1,
            clientX: startX,
            clientY: startY + 180,
        })
        fireEvent.pointerUp(document.body, {
            pointerId: 1,
            clientX: startX,
            clientY: startY + 180,
        })

        await waitFor(() => expect(reopenedChild).not.toHaveAttribute('data-open'))
        await expect(canvas.getByRole('dialog', { name: 'Transaction' })).toBeVisible()
        await expect(parentField).toHaveValue('Unsaved parent value')
    },
}

export const KeyboardInteraction: Story = {
    render: () => (
        <div className="max-w-sm space-y-2 text-sm text-muted-foreground">
            <p>Tab moves focus within the open drawer. Escape closes it and returns focus here.</p>
            <Drawer>
                <DrawerTrigger render={<Button />}>Open with keyboard</DrawerTrigger>
                <DrawerContent>
                    <DrawerTitle>Keyboard panel</DrawerTitle>
                    <DrawerDescription>Press Escape to close.</DrawerDescription>
                    <DrawerBody className="py-4">
                        <Button type="button">First action</Button>
                    </DrawerBody>
                    <DrawerFooter>
                        <DrawerClose render={<Button variant="outlined" />}>Close</DrawerClose>
                    </DrawerFooter>
                </DrawerContent>
            </Drawer>
        </div>
    ),
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement.ownerDocument.body)
        const trigger = canvas.getByRole('button', { name: 'Open with keyboard' })

        await userEvent.click(trigger)
        const dialog = await canvas.findByRole('dialog', { name: 'Keyboard panel' })
        const firstAction = within(dialog).getByRole('button', { name: 'First action' })
        const close = within(dialog).getByRole('button', { name: 'Close' })

        await waitFor(() => expect(firstAction).toHaveFocus())
        await userEvent.tab()
        await waitFor(() => expect(close).toHaveFocus())
        await userEvent.tab()
        await waitFor(() => expect(firstAction).toHaveFocus())
        await userEvent.tab({ shift: true })
        await waitFor(() => expect(close).toHaveFocus())
        await userEvent.tab({ shift: true })
        await waitFor(() => expect(firstAction).toHaveFocus())

        await userEvent.keyboard('{Escape}')
        await waitFor(() => expect(dialog).not.toHaveAttribute('data-open'))
        await waitFor(() => expect(trigger).toHaveFocus())
    },
}

export const DesktopPresentation: Story = {
    render: () => <DrawerExample title="Centered desktop presentation" />,
    globals: { viewport: { value: 'desktop', isRotated: false } },
}

export const MobileViewport: Story = {
    render: () => <DrawerExample />,
    globals: { viewport: { value: 'smallMobile', isRotated: false } },
}

export const DarkTheme: Story = {
    render: () => <DrawerExample longContent />,
    decorators: [
        (Story) => (
            <div className="dark min-h-screen bg-background p-4">
                <Story />
            </div>
        ),
    ],
}

export const ReducedMotion: Story = {
    render: () => <DrawerExample />,
    parameters: {
        docs: {
            description: {
                story: 'The drawer and backdrop use motion-reduce:transition-none when the operating system requests reduced motion.',
            },
        },
    },
}
