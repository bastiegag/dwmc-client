import type { Meta, StoryObj } from '@storybook/react-vite'
import { http, HttpResponse } from 'msw'
import { expect, waitFor } from 'storybook/test'

import { supabase } from '@/lib/supabase/client'

import { withAppProviders } from '../../../../.storybook/with-app-providers'
import { ResetPasswordForm } from './ResetPasswordForm'

const authStorageKey = 'sb-localhost-auth-token'

let weakPasswordRequestCount = 0
let weakPasswordRequestBody: unknown
let weakPasswordAuthorization: string | null = null

const clearStoryAuthSession = async (storage: Storage) => {
    const { error } = await supabase.auth.signOut({ scope: 'local' })
    if (error) throw error
    storage.removeItem(authStorageKey)
}

const meta = {
    title: 'Design System/Product/Authentication/Reset Password Form',
    component: ResetPasswordForm,
    tags: ['autodocs'],
    decorators: [withAppProviders],
} satisfies Meta<typeof ResetPasswordForm>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}

export const ValidationErrors: Story = {
    play: async ({ canvas, userEvent }) => {
        await userEvent.click(canvas.getByRole('button', { name: 'Update password' }))
        await expect(
            canvas.findByText('Password must be at least 8 characters'),
        ).resolves.toBeVisible()
        await expect(canvas.findByText('Please confirm your password')).resolves.toBeVisible()
    },
}

export const WeakPasswordServerError: Story = {
    parameters: {
        msw: {
            handlers: [
                http.post('*/auth/v1/logout', () => new HttpResponse(null, { status: 204 })),
                http.put('*/auth/v1/user*', async ({ request }) => {
                    weakPasswordRequestCount += 1
                    weakPasswordAuthorization = request.headers.get('authorization')
                    weakPasswordRequestBody = await request.json()
                    return HttpResponse.json(
                        {
                            error_code: 'weak_password',
                            msg: 'Password found in breach database',
                            weak_password: {
                                reasons: ['password_found_in_breach_database'],
                                message: 'Password found in breach database',
                            },
                        },
                        { status: 422 },
                    )
                }),
            ],
        },
    },
    play: async ({ canvas, userEvent }) => {
        const password = canvas.getByLabelText(/^New Password/)
        const storage = password.ownerDocument.defaultView?.localStorage
        if (!storage) throw new Error('Storybook local storage is unavailable.')

        await clearStoryAuthSession(storage)
        weakPasswordRequestCount = 0
        weakPasswordRequestBody = undefined
        weakPasswordAuthorization = null
        storage.setItem(
            authStorageKey,
            JSON.stringify({
                access_token: 'storybook-access-token',
                refresh_token: 'storybook-refresh-token',
                expires_at: Math.floor(Date.now() / 1000) + 3600,
                user: { id: 'storybook-user', email: 'person@example.com' },
            }),
        )
        try {
            await userEvent.type(password, 'NewPassword123!')
            await userEvent.type(canvas.getByLabelText(/^Confirm New Password/), 'NewPassword123!')
            await userEvent.click(canvas.getByRole('button', { name: 'Update password' }))
            await waitFor(() => {
                expect(weakPasswordRequestCount).toBe(1)
                expect(weakPasswordAuthorization).toBe('Bearer storybook-access-token')
                expect(weakPasswordRequestBody).toEqual(
                    expect.objectContaining({ password: 'NewPassword123!' }),
                )

                expect(password).toHaveAttribute('aria-invalid', 'true')
                expect(password).toHaveFocus()
                expect(password).toHaveAccessibleDescription(
                    /this password does not meet the security requirements/i,
                )
            })
        } finally {
            await clearStoryAuthSession(storage)
        }
    },
}
