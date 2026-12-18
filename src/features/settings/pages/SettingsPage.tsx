import { PageHeader } from '@/components/layout'
import { Card } from '@/components/ui'

import { ThemePreferenceControl } from '../components/ThemePreferenceControl'

export const SettingsPage = () => (
    <section className="space-y-6" aria-labelledby="settings-heading">
        <PageHeader
            id="settings-heading"
            title="Settings"
            description="Manage your application preferences."
            className="max-w-3xl"
        />
        <Card className="max-w-3xl">
            <section aria-labelledby="appearance-heading" className="space-y-1">
                <h2 id="appearance-heading" className="text-lg font-semibold">
                    Appearance
                </h2>
                <p className="text-sm text-muted-foreground">
                    Choose how DWMC looks on this device.
                </p>
            </section>
            <div className="mt-4">
                <ThemePreferenceControl />
            </div>
        </Card>
    </section>
)

export default SettingsPage
