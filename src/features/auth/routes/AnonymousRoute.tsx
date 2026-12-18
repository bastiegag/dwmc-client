import { Navigate, Outlet, useLocation } from 'react-router-dom'

import { useAuth } from '@/features/auth/hooks'

import { featureFlags } from '@/shared/config'

import { AuthRouteLoading } from './AuthRouteLoading'

export const AnonymousRoute = ({
    requiresSignupEnabled = false,
}: {
    requiresSignupEnabled?: boolean
}) => {
    const { isAuthenticated, isLoading } = useAuth()
    const location = useLocation()

    if (isLoading) {
        return <AuthRouteLoading />
    }

    if (isAuthenticated) {
        return <Navigate to="/dashboard" state={{ from: location }} replace />
    }

    if (requiresSignupEnabled && !featureFlags.signup) {
        return <Navigate to="/login" replace />
    }

    return <Outlet />
}
