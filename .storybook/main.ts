import type { StorybookConfig } from '@storybook/react-vite'
import path from 'path'
import { fileURLToPath } from 'url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))

const config: StorybookConfig = {
    stories: ['../src/**/*.stories.@(js|jsx|mjs|ts|tsx)'],
    addons: [
        '@storybook/addon-a11y',
        '@storybook/addon-themes',
        '@storybook/addon-docs',
        '@storybook/addon-vitest',
        '@chromatic-com/storybook',
    ],
    framework: { name: '@storybook/react-vite', options: {} },
    viteFinal: async (config) => {
        if (config.resolve) {
            config.resolve.alias = {
                ...config.resolve.alias,
                '@': path.resolve(__dirname, '../src'),
            }
        }
        config.define = {
            ...config.define,
            'import.meta.env.VITE_API_URL': '"http://localhost:8787"',
            'import.meta.env.VITE_SUPABASE_URL': '"http://localhost:8788"',
            'import.meta.env.VITE_SUPABASE_ANON_KEY': '"test-anon-key"',
            'import.meta.env.VITE_APP_URL': '"http://localhost:6006"',
            'import.meta.env.VITE_FEATURE_SIGNUP': '"true"',
        }
        return config
    },
}

export default config
