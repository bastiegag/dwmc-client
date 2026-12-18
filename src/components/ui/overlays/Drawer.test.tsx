import { useState } from 'react'

import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'

import { Button } from '../actions/Button'
import { Input } from '../forms/Input'
import {
    Drawer,
    DrawerBody,
    DrawerClose,
    DrawerContent,
    DrawerDescription,
    DrawerFooter,
    DrawerTitle,
    DrawerTrigger,
} from './Drawer'

const renderDrawer = (preventClose = false) =>
    render(
        <Drawer preventClose={preventClose}>
            <DrawerTrigger render={<Button />}>Open drawer</DrawerTrigger>
            <DrawerContent>
                <DrawerTitle>Transaction filters</DrawerTitle>
                <DrawerDescription>Narrow the transaction list.</DrawerDescription>
                <DrawerBody data-testid="drawer-body">
                    <Button type="button">Body action</Button>
                </DrawerBody>
                <DrawerFooter>
                    <DrawerClose render={<Button variant="outlined" />}>Done</DrawerClose>
                </DrawerFooter>
            </DrawerContent>
        </Drawer>,
    )

const dragHandle = (handle: HTMLElement, endX: number, endY: number) => {
    fireEvent.pointerDown(handle, {
        pointerId: 1,
        isPrimary: true,
        button: 0,
        clientX: 20,
        clientY: 100,
    })
    fireEvent.pointerMove(document.body, {
        pointerId: 1,
        isPrimary: true,
        clientX: endX,
        clientY: endY,
    })
    fireEvent.pointerUp(document.body, {
        pointerId: 1,
        isPrimary: true,
        button: 0,
        clientX: endX,
        clientY: endY,
    })
}

const NestedDrawers = ({ preventChildClose = false }: { preventChildClose?: boolean }) => {
    const [childOpen, setChildOpen] = useState(false)

    return (
        <Drawer defaultOpen>
            <DrawerContent>
                <DrawerTitle>Parent drawer</DrawerTitle>
                <DrawerBody>
                    <Input aria-label="Parent field" defaultValue="Keep this value" />
                    <Drawer
                        open={childOpen}
                        onOpenChange={setChildOpen}
                        preventClose={preventChildClose}
                    >
                        <DrawerTrigger render={<Button />}>Open child drawer</DrawerTrigger>
                        <DrawerContent>
                            <DrawerTitle>Child drawer</DrawerTitle>
                            <DrawerBody data-testid="child-body">Child drawer content</DrawerBody>
                            <DrawerFooter>
                                <DrawerClose render={<Button />}>Close child</DrawerClose>
                            </DrawerFooter>
                        </DrawerContent>
                    </Drawer>
                </DrawerBody>
            </DrawerContent>
        </Drawer>
    )
}

describe('Drawer', () => {
    it('exposes an accessible dialog name and description when opened', async () => {
        const user = userEvent.setup()
        renderDrawer()

        await user.click(screen.getByRole('button', { name: 'Open drawer' }))
        const dialog = await screen.findByRole('dialog', { name: 'Transaction filters' })

        expect(dialog).toHaveAccessibleDescription('Narrow the transaction list.')
    })

    it('closes with Escape and restores focus to the trigger', async () => {
        const user = userEvent.setup()
        renderDrawer()
        const trigger = screen.getByRole('button', { name: 'Open drawer' })

        await user.click(trigger)
        const dialog = await screen.findByRole('dialog')
        await waitFor(() => expect(dialog.contains(document.activeElement)).toBe(true))
        await user.keyboard('{Escape}')

        await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
        expect(trigger).toHaveFocus()
    })

    it('closes through the close control', async () => {
        const user = userEvent.setup()
        renderDrawer()

        await user.click(screen.getByRole('button', { name: 'Open drawer' }))
        await user.click(await screen.findByRole('button', { name: 'Done' }))

        await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    })

    it('closes from the backdrop', async () => {
        const user = userEvent.setup()
        renderDrawer()

        await user.click(screen.getByRole('button', { name: 'Open drawer' }))
        await screen.findByRole('dialog')
        const backdrop = document.querySelector('[role="presentation"]')
        expect(backdrop).not.toBeNull()
        await user.click(backdrop as HTMLElement)

        await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    })

    it('traps keyboard focus within the open drawer', async () => {
        const user = userEvent.setup()
        renderDrawer()

        await user.click(screen.getByRole('button', { name: 'Open drawer' }))
        const dialog = await screen.findByRole('dialog')
        const bodyAction = within(dialog).getByRole('button', { name: 'Body action' })
        const done = within(dialog).getByRole('button', { name: 'Done' })

        await waitFor(() => expect(bodyAction).toHaveFocus())
        await user.tab()
        await waitFor(() => expect(done).toHaveFocus())
        await user.tab()
        await waitFor(() => expect(bodyAction).toHaveFocus())
        await user.tab({ shift: true })
        await waitFor(() => expect(done).toHaveFocus())
        await user.tab({ shift: true })
        await waitFor(() => expect(bodyAction).toHaveFocus())
    })

    it('supports controlled open state', async () => {
        const user = userEvent.setup()
        const ControlledDrawer = () => {
            const [open, setOpen] = useState(false)
            return (
                <>
                    <Button onClick={() => setOpen(true)}>Open controlled drawer</Button>
                    <Drawer open={open} onOpenChange={setOpen}>
                        <DrawerContent>
                            <DrawerTitle>Controlled drawer</DrawerTitle>
                            <DrawerClose render={<Button />}>Close controlled drawer</DrawerClose>
                        </DrawerContent>
                    </Drawer>
                </>
            )
        }

        render(<ControlledDrawer />)
        await user.click(screen.getByRole('button', { name: 'Open controlled drawer' }))
        expect(await screen.findByRole('dialog', { name: 'Controlled drawer' })).toBeVisible()
        await user.click(screen.getByRole('button', { name: 'Close controlled drawer' }))

        await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    })

    it('moves with a downward gesture and closes after crossing the distance threshold', async () => {
        const user = userEvent.setup()
        renderDrawer()

        await user.click(screen.getByRole('button', { name: 'Open drawer' }))
        const dialog = await screen.findByRole('dialog')
        const handle = screen.getByRole('heading', { name: 'Transaction filters' })

        fireEvent.pointerDown(handle, {
            pointerId: 1,
            isPrimary: true,
            button: 0,
            clientX: 20,
            clientY: 100,
        })
        fireEvent.pointerMove(document.body, {
            pointerId: 1,
            isPrimary: true,
            clientX: 20,
            clientY: 180,
        })
        expect(dialog.style.transform).toBe('translateY(80px)')

        fireEvent.pointerMove(document.body, {
            pointerId: 1,
            isPrimary: true,
            clientX: 20,
            clientY: 240,
        })
        fireEvent.pointerUp(document.body, {
            pointerId: 1,
            isPrimary: true,
            button: 0,
            clientX: 20,
            clientY: 240,
        })

        await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    })

    it('restores its position after a short downward drag', async () => {
        const user = userEvent.setup()
        renderDrawer()

        await user.click(screen.getByRole('button', { name: 'Open drawer' }))
        const dialog = await screen.findByRole('dialog')
        const handle = screen.getByRole('heading', { name: 'Transaction filters' })

        fireEvent.pointerDown(handle, {
            pointerId: 1,
            isPrimary: true,
            button: 0,
            clientX: 20,
            clientY: 100,
        })
        fireEvent.pointerMove(document.body, {
            pointerId: 1,
            isPrimary: true,
            clientX: 20,
            clientY: 120,
        })
        expect(dialog.style.transform).toBe('translateY(20px)')
        fireEvent.pointerUp(document.body, {
            pointerId: 1,
            isPrimary: true,
            button: 0,
            clientX: 20,
            clientY: 120,
        })

        expect(dialog).toBeVisible()
        expect(dialog.style.transform).toBe('')
    })

    it('does not dismiss on upward or horizontal movement', async () => {
        const user = userEvent.setup()

        for (const [endX, endY] of [
            [20, 60],
            [100, 105],
        ]) {
            const { unmount } = renderDrawer()
            await user.click(screen.getByRole('button', { name: 'Open drawer' }))
            const dialog = await screen.findByRole('dialog')
            dragHandle(screen.getByRole('heading', { name: 'Transaction filters' }), endX, endY)

            expect(dialog).toBeVisible()
            unmount()
        }
    })

    it('resets canceled gestures and leaves body controls available', async () => {
        const user = userEvent.setup()
        renderDrawer()

        await user.click(screen.getByRole('button', { name: 'Open drawer' }))
        const dialog = await screen.findByRole('dialog')
        const body = screen.getByTestId('drawer-body')

        fireEvent.pointerDown(body, {
            pointerId: 1,
            isPrimary: true,
            button: 0,
            clientX: 20,
            clientY: 100,
        })
        fireEvent.pointerMove(document.body, {
            pointerId: 1,
            isPrimary: true,
            clientX: 20,
            clientY: 180,
        })
        fireEvent.pointerCancel(document.body, { pointerId: 1 })

        expect(dialog).toBeVisible()
        expect(dialog.style.transform).toBe('')
        await user.click(screen.getByRole('button', { name: 'Body action' }))
        expect(dialog).toBeVisible()
    })

    it('blocks Escape, close-button, and swipe dismissal when preventClose is set', async () => {
        const user = userEvent.setup()
        renderDrawer(true)

        await user.click(screen.getByRole('button', { name: 'Open drawer' }))
        const dialog = await screen.findByRole('dialog')
        await user.keyboard('{Escape}')
        expect(dialog).toBeVisible()

        dragHandle(screen.getByRole('heading', { name: 'Transaction filters' }), 20, 260)
        expect(dialog).toBeVisible()
        expect(dialog.style.transform).toBe('')

        await user.click(screen.getByRole('button', { name: 'Done' }))
        expect(dialog).toBeVisible()
    })

    it('keeps the parent drawer and its form state when a nested drawer closes', async () => {
        const user = userEvent.setup()
        render(<NestedDrawers />)

        const parent = screen.getByRole('dialog', { name: 'Parent drawer' })
        const field = screen.getByRole('textbox', { name: 'Parent field' })
        const childTrigger = screen.getByRole('button', { name: 'Open child drawer' })
        await user.clear(field)
        await user.type(field, 'Unsaved parent value')
        await user.click(childTrigger)

        const child = await screen.findByRole('dialog', { name: 'Child drawer' })
        expect(child).toBeVisible()
        fireEvent.scroll(screen.getByTestId('child-body'))
        expect(child).toBeVisible()
        await user.keyboard('{Escape}')

        await waitFor(() =>
            expect(screen.queryByRole('dialog', { name: 'Child drawer' })).not.toBeInTheDocument(),
        )
        expect(parent).toBeVisible()
        expect(field).toHaveValue('Unsaved parent value')
        await waitFor(() => expect(childTrigger).toHaveFocus())
    })

    it('dismisses only the child drawer when dragging its handle', async () => {
        const user = userEvent.setup()
        render(<NestedDrawers />)

        const parent = screen.getByRole('dialog', { name: 'Parent drawer' })
        const childTrigger = screen.getByRole('button', { name: 'Open child drawer' })
        await user.click(childTrigger)

        const child = await screen.findByRole('dialog', { name: 'Child drawer' })
        const childHandle = child.querySelector('[data-drawer-handle]')
        expect(childHandle).not.toBeNull()
        dragHandle(childHandle as HTMLElement, 20, 260)

        await waitFor(() =>
            expect(screen.queryByRole('dialog', { name: 'Child drawer' })).not.toBeInTheDocument(),
        )
        expect(parent).toBeVisible()
        expect(screen.getByRole('textbox', { name: 'Parent field' })).toHaveValue('Keep this value')
    })

    it('renders a nested backdrop and dismisses only the child when it is clicked', async () => {
        const user = userEvent.setup()
        render(<NestedDrawers />)

        const parent = screen.getByRole('dialog', { name: 'Parent drawer' })
        const field = screen.getByRole('textbox', { name: 'Parent field' })
        const childTrigger = screen.getByRole('button', { name: 'Open child drawer' })
        await user.clear(field)
        await user.type(field, 'Unsaved parent value')
        await user.click(childTrigger)

        const child = await screen.findByRole('dialog', { name: 'Child drawer' })
        await waitFor(() => expect(child.contains(document.activeElement)).toBe(true))

        const backdrops = Array.from(document.querySelectorAll('[role="presentation"][data-open]'))
        expect(backdrops).toHaveLength(2)
        const childBackdrop = backdrops[1]
        if (!childBackdrop) throw new Error('The nested drawer backdrop was not rendered.')
        await user.click(childBackdrop)

        await waitFor(() => expect(child).not.toBeInTheDocument())
        expect(parent).toBeVisible()
        expect(field).toHaveValue('Unsaved parent value')
    })

    it('blocks nested dismissal while a child operation is pending', async () => {
        const user = userEvent.setup()
        render(<NestedDrawers preventChildClose />)

        const parent = screen.getByRole('dialog', { name: 'Parent drawer' })
        const childTrigger = screen.getByRole('button', { name: 'Open child drawer' })
        await user.click(childTrigger)
        const child = await screen.findByRole('dialog', { name: 'Child drawer' })
        const childBackdrop = Array.from(
            document.querySelectorAll('[role="presentation"][data-open]'),
        )[1]
        if (!childBackdrop) throw new Error('The nested drawer backdrop was not rendered.')

        await user.keyboard('{Escape}')
        expect(child).toBeVisible()
        await user.click(childBackdrop)
        expect(child).toBeVisible()
        await user.click(screen.getByRole('button', { name: 'Close child' }))
        expect(child).toBeVisible()
        const childHandle = child.querySelector('[data-drawer-handle]')
        if (!(childHandle instanceof HTMLElement)) {
            throw new Error('The child drawer handle was not rendered.')
        }
        dragHandle(childHandle, 20, 260)
        expect(child).toBeVisible()
        expect(parent).toBeVisible()
    })
})
