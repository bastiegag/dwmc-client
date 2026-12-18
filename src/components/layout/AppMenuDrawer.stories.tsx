import { type ComponentProps, type ReactNode, useEffect } from 'react'
import { MemoryRouter } from 'react-router-dom'

import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, fireEvent, userEvent, waitFor, within } from 'storybook/test'

import { AppMenuDrawer } from './AppMenuDrawer'

const MenuStory = (args: ComponentProps<typeof AppMenuDrawer>) => (
    <MemoryRouter initialEntries={['/dashboard']}>
        <div className="min-h-screen bg-primary p-4 text-primary-foreground">
            <AppMenuDrawer {...args} />
        </div>
    </MemoryRouter>
)

const DarkThemeWrapper = ({ children }: { children: ReactNode }) => {
    useEffect(() => {
        const root = document.documentElement
        const wasDark = root.classList.contains('dark')
        root.classList.add('dark')

        return () => {
            if (!wasDark) root.classList.remove('dark')
        }
    }, [])

    return <div className="min-h-screen bg-background text-foreground">{children}</div>
}

const meta = {
    title: 'Design System/Patterns/Navigation/App Menu Drawer',
    component: AppMenuDrawer,
    tags: ['autodocs'],
    parameters: {
        layout: 'fullscreen',
        docs: {
            description: {
                component:
                    'The hamburger menu is available on mobile and desktop. It provides Categories, Profile, Settings, and Logout; route changes close the modal drawer without carrying period or filter query parameters. Base UI manages modal focus, Escape/backdrop dismissal, focus restoration, and the shared drawer animations.',
            },
        },
    },
    args: { onLogout: async () => undefined },
    render: (args) => <MenuStory {...args} />,
} satisfies Meta<typeof AppMenuDrawer>

export default meta
type Story = StoryObj<typeof meta>

export const ClosedMenu: Story = {}

export const OpenMenu: Story = {
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement)
        await userEvent.click(canvas.getByRole('button', { name: 'Open menu' }))
        await within(canvasElement.ownerDocument.body).findByRole('dialog', { name: 'Menu' })
    },
}

export const MobileViewport: Story = {
    parameters: { viewport: { defaultViewport: 'mobile1' } },
}

export const DesktopViewport: Story = {
    parameters: { viewport: { defaultViewport: 'desktop' } },
}

export const DarkTheme: Story = {
    decorators: [
        (StoryComponent) => (
            <DarkThemeWrapper>
                <StoryComponent />
            </DarkThemeWrapper>
        ),
    ],
}

export const LogoutPending: Story = {
    args: { isLoggingOut: true },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement)
        await userEvent.click(canvas.getByRole('button', { name: 'Open menu' }))
        await within(canvasElement.ownerDocument.body).findByRole('button', {
            name: 'Logging out...',
        })
    },
}

export const KeyboardNavigation: Story = {
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement)
        const trigger = canvas.getByRole('button', { name: 'Open menu' })
        trigger.focus()
        await userEvent.keyboard('{Enter}')

        const dialog = await within(canvasElement.ownerDocument.body).findByRole('dialog', {
            name: 'Menu',
        })
        await within(dialog).getByRole('button', { name: 'Close menu' }).focus()
        await userEvent.tab()
        expect(dialog.contains(canvasElement.ownerDocument.activeElement)).toBe(true)
    },
}

export const SwipeDismissal: Story = {
    parameters: { viewport: { defaultViewport: 'mobile1' } },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement)
        const body = within(canvasElement.ownerDocument.body)
        await userEvent.click(canvas.getByRole('button', { name: 'Open menu' }))

        const dialog = await body.findByRole('dialog', { name: 'Menu' })
        const handle = within(dialog).getByRole('heading', { name: 'Menu' })
        if (!(handle instanceof HTMLElement)) {
            throw new Error('The menu drawer title was not rendered.')
        }

        fireEvent.pointerDown(handle, {
            pointerId: 1,
            isPrimary: true,
            button: 0,
            clientX: 180,
            clientY: 100,
        })
        fireEvent.pointerMove(document.body, {
            pointerId: 1,
            clientX: 180,
            clientY: 260,
        })
        fireEvent.pointerUp(document.body, {
            pointerId: 1,
            clientX: 180,
            clientY: 260,
        })

        await waitFor(() => expect(body.queryByRole('dialog', { name: 'Menu' })).toBeNull())
    },
}
