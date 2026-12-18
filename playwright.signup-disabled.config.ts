import { defineConfig, devices } from '@playwright/test'

export default defineConfig({
    testDir: './e2e',
    testMatch: /signup-disabled\.spec\.ts/,
    fullyParallel: true,
    forbidOnly: !!process.env.CI,
    retries: process.env.CI ? 2 : 0,
    workers: process.env.CI ? 1 : undefined,
    reporter: 'html',
    use: {
        baseURL: 'http://localhost:5184',
        trace: 'on-first-retry',
    },
    projects: [
        {
            name: 'signup-disabled',
            use: { ...devices['Desktop Chrome'] },
        },
    ],
    webServer: {
        command: 'npm run dev -- --port 5184 --strictPort --bypass-lock',
        url: 'http://localhost:5184',
        reuseExistingServer: false,
        env: {
            BROWSER: 'none',
            VITE_API_URL: '/api/v1',
            VITE_FEATURE_SIGNUP: 'false',
            VITE_APP_URL: 'http://localhost:5184',
            VITE_SUPABASE_URL: 'http://localhost:8788',
            VITE_SUPABASE_ANON_KEY: 'test-anon-key',
        },
    },
})
