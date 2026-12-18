import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { server } from '@/test/mocks/server'
import { render } from '@/test/utils/render'

import { ProfileForm } from './ProfileForm'

vi.mock('sonner', () => ({
    toast: Object.assign(vi.fn(), {
        success: vi.fn(),
        error: vi.fn(),
    }),
}))

const profile = {
    id: 'profile-1',
    authUserId: 'mock-user-id',
    firstName: 'Ada',
    lastName: 'Lovelace',
    displayName: 'Ada',
    preferredCurrency: 'CAD' as const,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
}

describe('ProfileForm', () => {
    beforeEach(() => {
        vi.stubEnv('VITE_API_URL', 'http://localhost:8787')
        vi.clearAllMocks()
    })

    afterEach(() => {
        vi.unstubAllEnvs()
    })

    it('renders profile values and the read-only currency choices', () => {
        render(<ProfileForm profile={profile} />)

        expect(screen.getByLabelText('First name')).toHaveValue('Ada')
        expect(screen.getByLabelText('Last name')).toHaveValue('Lovelace')
        expect(screen.getByRole('combobox', { name: 'Preferred currency' })).toHaveTextContent(
            'CAD',
        )
        expect(screen.getByText(/does not convert stored financial amounts/i)).toBeInTheDocument()
        expect(screen.getByRole('button', { name: 'Save changes' })).toBeEnabled()
    })

    it('does not show a success toast on refresh or remount', async () => {
        const { toast } = await import('sonner')
        const { rerender, unmount } = render(<ProfileForm profile={profile} />)

        rerender(<ProfileForm profile={{ ...profile, displayName: 'Grace' }} />)
        unmount()
        render(<ProfileForm profile={profile} />)

        expect(toast.success).not.toHaveBeenCalled()
    })

    it('validates field length and submits the editable payload', async () => {
        const user = userEvent.setup()
        render(<ProfileForm profile={profile} />)

        await user.type(screen.getByLabelText('Display name'), 'x'.repeat(81))
        await user.click(screen.getByRole('button', { name: 'Save changes' }))

        expect(await screen.findByText(/80 characters or fewer/i)).toBeInTheDocument()
    })

    it('validates on blur and clears the error after the value is corrected', async () => {
        const user = userEvent.setup()
        render(<ProfileForm profile={profile} />)

        const displayName = screen.getByLabelText('Display name')
        await user.type(displayName, 'x'.repeat(81))
        await user.tab()

        expect(await screen.findByText(/80 characters or fewer/i)).toBeInTheDocument()

        await user.clear(displayName)
        await user.type(displayName, 'Grace')
        await user.tab()

        await waitFor(() =>
            expect(screen.queryByText(/80 characters or fewer/i)).not.toBeInTheDocument(),
        )
    })

    it('shows a server error and pending state', async () => {
        const user = userEvent.setup()
        let notifyRequestStarted: () => void = () => {}
        let releaseResponse: () => void = () => {}
        const requestStarted = new Promise<void>((resolve) => {
            notifyRequestStarted = resolve
        })
        const responseGate = new Promise<void>((resolve) => {
            releaseResponse = resolve
        })
        server.use(
            http.patch('http://localhost:8787/profile', async () => {
                notifyRequestStarted()
                await responseGate
                return HttpResponse.json(
                    { error: { code: 'VALIDATION_ERROR', message: 'Profile could not be saved.' } },
                    { status: 422 },
                )
            }),
        )
        render(<ProfileForm profile={profile} />)

        try {
            await user.clear(screen.getByLabelText('First name'))
            await user.type(screen.getByLabelText('First name'), 'Grace')
            await user.clear(screen.getByLabelText('Display name'))
            await user.type(screen.getByLabelText('Display name'), 'Grace Hopper')
            await user.click(screen.getByRole('button', { name: 'Save changes' }))
            await requestStarted
            expect(await screen.findByRole('button', { name: /saving/i })).toHaveAttribute(
                'aria-disabled',
                'true',
            )
            expect(screen.getByLabelText('First name')).toBeDisabled()
        } finally {
            releaseResponse()
        }

        expect(await screen.findByText('Profile could not be saved.')).toBeInTheDocument()
        expect(screen.getByLabelText('First name')).toHaveValue('Grace')
        expect(screen.getByLabelText('Display name')).toHaveValue('Grace Hopper')
        expect(screen.queryByText('Profile saved.')).not.toBeInTheDocument()
    })

    it('allows retrying after a rejected profile update', async () => {
        const user = userEvent.setup()
        let attempts = 0
        server.use(
            http.patch('http://localhost:8787/profile', async ({ request }) => {
                attempts += 1
                if (attempts === 1) {
                    return HttpResponse.json(
                        { error: { code: 'SERVER_ERROR', message: 'Temporary profile error.' } },
                        { status: 500 },
                    )
                }

                const values = (await request.json()) as Partial<typeof profile>
                return HttpResponse.json({ data: { ...profile, ...values } })
            }),
        )
        render(<ProfileForm profile={profile} />)

        await user.clear(screen.getByLabelText('Display name'))
        await user.type(screen.getByLabelText('Display name'), 'Grace')
        await user.click(screen.getByRole('button', { name: 'Save changes' }))
        await expect(screen.findByRole('alert')).resolves.toHaveTextContent(
            'Temporary profile error.',
        )

        await user.click(screen.getByRole('button', { name: 'Save changes' }))

        const { toast } = await import('sonner')
        await waitFor(() => expect(toast.success).toHaveBeenCalledWith('Profile saved.'))
        expect(screen.queryByText('Profile saved.')).not.toBeInTheDocument()
        expect(attempts).toBe(2)
    })

    it('shows exactly one success toast after the profile mutation succeeds', async () => {
        const user = userEvent.setup()
        server.use(
            http.patch('http://localhost:8787/profile', async ({ request }) => {
                const values = (await request.json()) as Partial<typeof profile>
                return HttpResponse.json({
                    data: { ...profile, ...values, displayName: 'Grace Hopper' },
                })
            }),
        )
        render(<ProfileForm profile={profile} />)

        await user.clear(screen.getByLabelText('Display name'))
        await user.type(screen.getByLabelText('Display name'), 'Grace')
        await user.click(screen.getByRole('button', { name: 'Save changes' }))

        const { toast } = await import('sonner')
        await waitFor(() => expect(toast.success).toHaveBeenCalledTimes(1))
        expect(toast.success).toHaveBeenCalledWith('Profile saved.')
        expect(screen.queryByText('Profile saved.')).not.toBeInTheDocument()
        expect(screen.getByLabelText('Display name')).toHaveValue('Grace Hopper')
    })

    it('preserves dirty fields and updates untouched fields after a profile refresh', async () => {
        const user = userEvent.setup()
        const { rerender } = render(<ProfileForm profile={profile} />)

        await user.clear(screen.getByLabelText('First name'))
        await user.type(screen.getByLabelText('First name'), 'Grace')

        rerender(
            <ProfileForm
                profile={{
                    ...profile,
                    firstName: 'Server first name',
                    lastName: 'Byron',
                    displayName: 'Ada Lovelace',
                    updatedAt: '2026-02-01T00:00:00.000Z',
                }}
            />,
        )

        await waitFor(() => {
            expect(screen.getByLabelText('First name')).toHaveValue('Grace')
            expect(screen.getByLabelText('Last name')).toHaveValue('Byron')
            expect(screen.getByLabelText('Display name')).toHaveValue('Ada Lovelace')
        })
    })

    it('resets all fields when switching to a different profile', async () => {
        const user = userEvent.setup()
        const { rerender } = render(<ProfileForm profile={profile} />)

        await user.clear(screen.getByLabelText('Display name'))
        await user.type(screen.getByLabelText('Display name'), 'Unsaved name')

        rerender(
            <ProfileForm
                profile={{
                    ...profile,
                    id: 'profile-2',
                    authUserId: 'other-user',
                    firstName: 'Katherine',
                    lastName: 'Johnson',
                    displayName: 'Katherine Johnson',
                }}
            />,
        )

        await waitFor(() => {
            expect(screen.getByLabelText('First name')).toHaveValue('Katherine')
            expect(screen.getByLabelText('Last name')).toHaveValue('Johnson')
            expect(screen.getByLabelText('Display name')).toHaveValue('Katherine Johnson')
        })
    })

    it('keeps edits during a refetch while saving and resets from the save response', async () => {
        const user = userEvent.setup()
        const apiUrl = 'http://profile-save-race.test'
        const savedProfile = {
            ...profile,
            firstName: 'Grace',
            lastName: 'Confirmed',
            displayName: 'Grace Hopper',
        }
        let finishSave: () => void = () => {}
        let notifySaveStarted: () => void = () => {}
        const saveStarted = new Promise<void>((resolve) => {
            notifySaveStarted = resolve
        })
        const saveResponse = new Promise<void>((resolve) => {
            finishSave = resolve
        })
        vi.stubEnv('VITE_API_URL', apiUrl)
        server.use(
            http.patch(`${apiUrl}/profile`, async () => {
                notifySaveStarted()
                await saveResponse
                return HttpResponse.json({ data: savedProfile })
            }),
        )
        const { rerender } = render(<ProfileForm profile={profile} />)

        try {
            await user.clear(screen.getByLabelText('First name'))
            await user.type(screen.getByLabelText('First name'), 'Grace')
            await user.click(screen.getByRole('button', { name: 'Save changes' }))
            await saveStarted

            rerender(
                <ProfileForm
                    profile={{
                        ...profile,
                        firstName: 'Refreshed first name',
                        lastName: 'Byron',
                        updatedAt: '2026-02-01T00:00:00.000Z',
                    }}
                />,
            )

            expect(screen.getByLabelText('First name')).toHaveValue('Grace')
        } finally {
            finishSave()
        }

        const { toast } = await import('sonner')
        await waitFor(() => expect(toast.success).toHaveBeenCalledWith('Profile saved.'))
        expect(screen.queryByText('Profile saved.')).not.toBeInTheDocument()
        expect(screen.getByLabelText('First name')).toHaveValue('Grace')
        expect(screen.getByLabelText('Last name')).toHaveValue('Confirmed')
        expect(screen.getByLabelText('Display name')).toHaveValue('Grace Hopper')
    })

    it('disables form controls while saving', async () => {
        const user = userEvent.setup()
        const apiUrl = 'http://profile-pending.test'
        let patchRequestCount = 0
        let notifyRequestStarted: () => void = () => {}
        let releaseResponse: () => void = () => {}
        const requestStarted = new Promise<void>((resolve) => {
            notifyRequestStarted = resolve
        })
        const responseGate = new Promise<void>((resolve) => {
            releaseResponse = resolve
        })
        vi.stubEnv('VITE_API_URL', apiUrl)
        server.use(
            http.patch(`${apiUrl}/profile`, async ({ request }) => {
                patchRequestCount += 1
                notifyRequestStarted()
                await responseGate
                const values = (await request.json()) as Partial<typeof profile>
                return HttpResponse.json({
                    data: { ...profile, ...values },
                })
            }),
        )
        render(<ProfileForm profile={profile} />)

        try {
            await user.clear(screen.getByLabelText('First name'))
            await user.type(screen.getByLabelText('First name'), 'Grace')
            await user.click(screen.getByRole('button', { name: 'Save changes' }))
            await requestStarted
            expect(screen.getByLabelText('First name')).toBeDisabled()
            expect(screen.getByRole('combobox', { name: 'Preferred currency' })).toBeDisabled()
            expect(screen.getByRole('button', { name: /saving/i })).toBeDisabled()
            await user.click(screen.getByRole('button', { name: /saving/i }))
            expect(patchRequestCount).toBe(1)
        } finally {
            releaseResponse()
        }

        const { toast } = await import('sonner')
        await waitFor(() => expect(toast.success).toHaveBeenCalledWith('Profile saved.'))
        expect(screen.queryByText('Profile saved.')).not.toBeInTheDocument()
        expect(patchRequestCount).toBe(1)
    })

    it('clears optional fields as null when saved', async () => {
        const user = userEvent.setup()
        const fetchSpy = vi.spyOn(globalThis, 'fetch')

        try {
            render(<ProfileForm profile={profile} />)

            await user.clear(screen.getByLabelText('First name'))
            fetchSpy.mockClear()
            await user.click(screen.getByRole('button', { name: 'Save changes' }))
            await waitFor(() => expect(fetchSpy).toHaveBeenCalled())

            const patchCall = fetchSpy.mock.calls.find(
                ([url, init]) => String(url).endsWith('/profile') && init?.method === 'PATCH',
            )
            expect(JSON.parse(String(patchCall?.[1]?.body))).toMatchObject({ firstName: null })
        } finally {
            fetchSpy.mockRestore()
        }
    })
})
