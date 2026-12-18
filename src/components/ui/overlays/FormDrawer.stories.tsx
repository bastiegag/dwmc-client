import { useState } from 'react'

import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, userEvent, waitFor, within } from 'storybook/test'

import { Button, Input } from '@/components/ui'

import { DrawerBody, DrawerFooter } from './Drawer'
import { FormDrawer } from './FormDrawer'

const FormDrawerExample = ({
    fullScreen = false,
    preventClose = false,
}: {
    fullScreen?: boolean
    preventClose?: boolean
}) => {
    const [open, setOpen] = useState(true)

    return (
        <div className="min-h-96 bg-background p-4">
            <Button type="button" onClick={() => setOpen(true)}>
                Open form
            </Button>
            <FormDrawer
                open={open}
                onOpenChange={setOpen}
                title="Edit account"
                description="Update the account name and save your changes."
                fullScreen={fullScreen}
                preventClose={preventClose}
            >
                <form onSubmit={(event) => event.preventDefault()}>
                    <DrawerBody className="space-y-4 py-4">
                        <label
                            htmlFor="account-name"
                            className="block space-y-2 text-sm font-medium"
                        >
                            Account name
                            <Input id="account-name" defaultValue="Household account" />
                        </label>
                        <p className="text-sm text-muted-foreground">
                            Your existing transactions keep their account association.
                        </p>
                    </DrawerBody>
                    <DrawerFooter>
                        <Button
                            type="button"
                            variant="outlined"
                            disabled={preventClose}
                            onClick={() => setOpen(false)}
                        >
                            Cancel
                        </Button>
                        <Button type="submit" disabled={preventClose}>
                            {preventClose ? 'Saving...' : 'Save changes'}
                        </Button>
                    </DrawerFooter>
                </form>
            </FormDrawer>
        </div>
    )
}

const meta = {
    title: 'Design System/Primitives/Overlays/Form Drawer',
    component: FormDrawer,
    tags: ['autodocs'],
    args: {
        open: true,
        onOpenChange: () => undefined,
        title: 'Edit account',
        children: null,
    },
    argTypes: {
        open: { control: false },
        onOpenChange: { control: false },
        title: { control: false },
        description: { control: false },
        children: { control: false },
        closeLabel: { control: false },
        className: { control: false },
    },
    parameters: {
        docs: {
            description: {
                component:
                    'Controlled drawer composition for create and edit forms. It provides the accessible header and responsive surface; keep form fields in DrawerBody and persistent form actions in DrawerFooter.',
            },
        },
    },
    render: (args) => (
        <FormDrawerExample fullScreen={args.fullScreen} preventClose={args.preventClose} />
    ),
} satisfies Meta<typeof FormDrawer>

export default meta
type Story = StoryObj<typeof meta>

export const Open: Story = {
    play: async ({ canvasElement }) => {
        const body = within(canvasElement.ownerDocument.body)
        const dialog = await body.findByRole('dialog', { name: 'Edit account' })
        await expect(within(dialog).getByRole('textbox', { name: 'Account name' })).toHaveValue(
            'Household account',
        )
        await userEvent.click(within(dialog).getByRole('button', { name: 'Close form' }))
        await waitFor(() => {
            expect(body.queryByRole('dialog', { name: 'Edit account' })).not.toBeInTheDocument()
        })
        await userEvent.click(body.getByRole('button', { name: 'Open form' }))
        const reopenedDialog = await body.findByRole('dialog', { name: 'Edit account' })
        await waitFor(() => expect(reopenedDialog).toBeVisible())
    },
}

export const FullScreenMobile: Story = {
    args: { fullScreen: true },
    parameters: { viewport: { defaultViewport: 'smallMobile' } },
}

export const SavingPreventsDismissal: Story = {
    args: { preventClose: true },
    play: async ({ canvasElement }) => {
        const dialog = await within(canvasElement.ownerDocument.body).findByRole('dialog', {
            name: 'Edit account',
        })
        await expect(within(dialog).getByRole('button', { name: 'Close form' })).toBeDisabled()
        await expect(within(dialog).getByRole('button', { name: 'Saving...' })).toBeDisabled()
    },
}
