import { SelectField } from '@/components/form'

import { type Theme, useTheme } from '@/shared/theme'

const themeOptions: Array<{ value: Theme; label: string; description: string }> = [
    {
        value: 'system',
        label: 'System',
        description: 'Follow your device preference.',
    },
    {
        value: 'light',
        label: 'Light',
        description: 'Use the light application theme.',
    },
    {
        value: 'dark',
        label: 'Dark',
        description: 'Use the dark application theme.',
    },
]

const isTheme = (value: unknown): value is Theme =>
    typeof value === 'string' && themeOptions.some((option) => option.value === value)

export const ThemePreferenceControl = () => {
    const { theme, setTheme } = useTheme()
    const selectedTheme = themeOptions.find((option) => option.value === theme)

    return (
        <SelectField
            id="theme"
            label="Theme"
            value={theme}
            valueLabel={selectedTheme?.label}
            className="sm:max-w-xs"
            options={themeOptions.map(({ value, label, description }) => ({
                value,
                label: (
                    <span className="flex flex-col gap-0.5">
                        <span>{label}</span>
                        <span className="text-xs font-normal text-muted-foreground">
                            {description}
                        </span>
                    </span>
                ),
            }))}
            onValueChange={(value) => {
                if (isTheme(value)) setTheme(value)
            }}
        />
    )
}
