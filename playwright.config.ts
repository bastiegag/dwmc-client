import { defineConfig, devices } from '@playwright/test'

export default defineConfig({
    testDir: './e2e',
    fullyParallel: true,
    forbidOnly: !!process.env.CI,
    retries: process.env.CI ? 2 : 0,
    workers: 1,
    reporter: 'html',
    use: {
        baseURL: 'http://localhost:5183',
        trace: 'on-first-retry',
    },
    projects: [
        {
            name: 'chromium',
            testIgnore: [
                /mobile-smoke\.spec\.ts/,
                /production-smoke\.spec\.ts/,
                /signup-disabled\.spec\.ts/,
            ],
            use: { ...devices['Desktop Chrome'] },
        },
        {
            name: 'mobile-chromium-smoke',
            testMatch: /mobile-smoke\.spec\.ts/,
            use: { ...devices['Pixel 5'] },
        },
    ],
    webServer: {
        command: 'npm run dev -- --port 5183 --strictPort --bypass-lock',
        url: 'http://localhost:5183',
        reuseExistingServer: false,
        env: {
            BROWSER: 'none',
            VITE_API_URL: '/api/v1',
            VITE_FEATURE_SIGNUP: 'true',
            VITE_APP_URL: 'http://localhost:5183',
            VITE_SUPABASE_URL: 'http://localhost:8788',
            VITE_SUPABASE_ANON_KEY: 'test-anon-key',
        },
    },
})
