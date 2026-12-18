import { QueryState } from '@/components/feedback'
import { PageHeader } from '@/components/layout'
import { Alert, Badge, Card } from '@/components/ui'

import { useAuth } from '@/features/auth'

import { getErrorMessage } from '@/shared/errors'

import { ProfileForm } from '../components/ProfileForm'
import { useProfile } from '../hooks'

export const ProfilePage = () => {
    const { user } = useAuth()
    const profile = useProfile()
    const hasProfile = profile.data !== undefined

    return (
        <section className="space-y-6" aria-labelledby="profile-heading">
            <PageHeader
                id="profile-heading"
                title="Profile"
                description="Manage your personal information and preferences."
                className="max-w-3xl"
            />
            <QueryState
                isLoading={profile.isLoading && !hasProfile}
                isError={profile.isError && !hasProfile}
                loadingLabel="Loading profile"
                errorTitle="Could not load profile"
                errorMessage={getErrorMessage(profile.error, '')}
                fallbackErrorMessage="Unable to load your profile. Please try again."
                onRetry={() => void profile.refetch()}
            />
            {profile.isError && hasProfile ? (
                <Alert
                    variant="warning"
                    role="status"
                    title="Profile refresh failed"
                    description={
                        getErrorMessage(profile.error, '') || 'Please try again in a moment.'
                    }
                    action={{
                        label: 'Retry',
                        disabled: profile.isFetching,
                        onClick: () => void profile.refetch(),
                    }}
                />
            ) : null}
            {hasProfile ? (
                <div className="max-w-3xl space-y-6">
                    <Card>
                        <section
                            aria-labelledby="account-information-heading"
                            className="space-y-3"
                        >
                            <h2 id="account-information-heading" className="text-lg font-semibold">
                                Account information
                            </h2>
                            <dl className="grid gap-1 sm:grid-cols-[9rem_minmax(0,1fr)] sm:items-center">
                                <dt className="flex flex-wrap items-center gap-2 text-sm font-medium">
                                    Email address
                                    <Badge variant="secondary">Read-only</Badge>
                                </dt>
                                <dd className="break-all text-sm text-muted-foreground">
                                    {user?.email ?? 'Unavailable'}
                                </dd>
                            </dl>
                        </section>
                    </Card>
                    <Card>
                        <ProfileForm
                            key={`${profile.data.authUserId}:${profile.data.id}`}
                            profile={profile.data}
                        />
                    </Card>
                </div>
            ) : null}
        </section>
    )
}
