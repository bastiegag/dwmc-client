import { MemoryRouter, Route, Routes, useLocation, useNavigate } from 'react-router-dom'

import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { AnonymousRoute } from '@/features/auth/routes/AnonymousRoute'

const useAuthMock = vi.hoisted(() => vi.fn())

vi.mock('@/features/auth/hooks', () => ({ useAuth: useAuthMock }))

const LocationProbe = () => {
    const location = useLocation()
    const navigate = useNavigate()

    return (
        <>
            <output data-testid="current-path">{location.pathname}</output>
            <button onClick={() => navigate(-1)}>Go back</button>
        </>
    )
}

const renderRoute = (initialEntries = ['/login']) =>
    render(
        <MemoryRouter initialEntries={initialEntries}>
            <Routes>
                <Route element={<AnonymousRoute />}>
                    <Route path="/login" element={<div>login</div>} />
                    <Route path="/forgot-password" element={<div>forgot password</div>} />
                </Route>
                <Route element={<AnonymousRoute requiresSignupEnabled />}>
                    <Route path="/signup" element={<div>signup form</div>} />
                </Route>
                <Route path="/dashboard" element={<div>dashboard</div>} />
            </Routes>
            <LocationProbe />
        </MemoryRouter>,
    )

afterEach(() => {
    vi.unstubAllEnvs()
})

describe('AnonymousRoute', () => {
    it('renders its child for signed-out users', () => {
        useAuthMock.mockReturnValue({ isAuthenticated: false, isLoading: false })

        renderRoute()

        expect(screen.getByText('login')).toBeVisible()
    })

    it('redirects signed-in users to the dashboard', () => {
        useAuthMock.mockReturnValue({ isAuthenticated: true, isLoading: false })

        renderRoute()

        expect(screen.getByText('dashboard')).toBeVisible()
    })

    it('shows an accessible loading state while authentication is checked', () => {
        useAuthMock.mockReturnValue({ isAuthenticated: false, isLoading: true })

        renderRoute()

        expect(screen.getByRole('status', { name: /checking authentication/i })).toBeInTheDocument()
        expect(screen.queryByText('login')).not.toBeInTheDocument()
    })

    it('allows anonymous users to access signup when enabled', () => {
        vi.stubEnv('VITE_FEATURE_SIGNUP', 'true')
        useAuthMock.mockReturnValue({ isAuthenticated: false, isLoading: false })

        renderRoute(['/signup'])

        expect(screen.getByText('signup form')).toBeVisible()
    })

    it('redirects disabled signup to login with replacement navigation', async () => {
        vi.stubEnv('VITE_FEATURE_SIGNUP', 'false')
        useAuthMock.mockReturnValue({ isAuthenticated: false, isLoading: false })
        const user = userEvent.setup()

        renderRoute(['/forgot-password', '/signup'])

        expect(screen.getByText('login')).toBeVisible()
        expect(screen.queryByText('signup form')).not.toBeInTheDocument()
        expect(screen.getByTestId('current-path')).toHaveTextContent('/login')

        await user.click(screen.getByRole('button', { name: /go back/i }))

        expect(screen.getByText('forgot password')).toBeVisible()
        expect(screen.getByTestId('current-path')).toHaveTextContent('/forgot-password')
    })

    it('preserves authenticated-user redirection when signup is disabled', () => {
        vi.stubEnv('VITE_FEATURE_SIGNUP', 'false')
        useAuthMock.mockReturnValue({ isAuthenticated: true, isLoading: false })

        renderRoute(['/signup'])

        expect(screen.getByText('dashboard')).toBeVisible()
        expect(screen.queryByText('login')).not.toBeInTheDocument()
    })
})
