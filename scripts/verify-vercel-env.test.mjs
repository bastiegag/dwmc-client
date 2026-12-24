import assert from 'node:assert/strict'
import { mkdtemp, mkdir, rm, writeFile } from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import test from 'node:test'

import { verifyVercelEnvironment } from './verify-vercel-env.mjs'

const expected = {
    APP_EXPECTED_VITE_APP_URL: 'https://staging.example',
    APP_EXPECTED_API_URL: 'https://api.staging.example',
    APP_EXPECTED_SUPABASE_URL: 'https://auth.staging.example',
    APP_EXPECTED_VITE_SIGNUP: 'false',
}

const setup = async (environmentText) => {
    const directory = await mkdtemp(path.join(os.tmpdir(), 'vercel-env-test-'))
    await mkdir(path.join(directory, '.vercel'), { recursive: true })
    await writeFile(path.join(directory, '.vercel/.env.preview.local'), environmentText)
    return directory
}

test('pulled Vercel browser configuration must match staging and contain only reviewed VITE values', async (t) => {
    const directory = await setup(
        [
            'VITE_APP_URL="https://staging.example"',
            'VITE_API_URL="https://api.staging.example"',
            'VITE_SUPABASE_URL="https://auth.staging.example"',
            'VITE_SUPABASE_ANON_KEY="synthetic-public-anon-key"',
            'VITE_FEATURE_SIGNUP="false"',
        ].join('\n'),
    )
    t.after(() => rm(directory, { recursive: true, force: true }))

    assert.deepEqual(
        await verifyVercelEnvironment({ directory, environment: 'staging', expected }),
        { environment: 'staging', target: 'preview' },
    )
})

test('missing or cross-environment browser configuration is rejected', async (t) => {
    const directory = await setup(
        [
            'VITE_APP_URL="https://staging.example"',
            'VITE_API_URL="https://api.production.example"',
            'VITE_SUPABASE_URL="https://auth.staging.example"',
            'VITE_SUPABASE_ANON_KEY="synthetic-public-anon-key"',
            'VITE_FEATURE_SIGNUP="false"',
        ].join('\n'),
    )
    t.after(() => rm(directory, { recursive: true, force: true }))

    await assert.rejects(
        verifyVercelEnvironment({ directory, environment: 'staging', expected }),
        /does not match/,
    )
})

test('unknown VITE variables and Supabase service-role keys are rejected', async (t) => {
    const directory = await setup(
        [
            'VITE_APP_URL="https://staging.example"',
            'VITE_API_URL="https://api.staging.example"',
            'VITE_SUPABASE_URL="https://auth.staging.example"',
            'VITE_SUPABASE_ANON_KEY="synthetic-public-anon-key"',
            'VITE_FEATURE_SIGNUP="false"',
            'VITE_PRIVATE_TOKEN="synthetic-secret"',
        ].join('\n'),
    )
    t.after(() => rm(directory, { recursive: true, force: true }))

    await assert.rejects(
        verifyVercelEnvironment({ directory, environment: 'staging', expected }),
        /unreviewed VITE_/,
    )

    const serviceRoleKey = `header.${Buffer.from(JSON.stringify({ role: 'service_role' })).toString('base64url')}.signature`
    await writeFile(
        path.join(directory, '.vercel/.env.preview.local'),
        [
            'VITE_APP_URL="https://staging.example"',
            'VITE_API_URL="https://api.staging.example"',
            'VITE_SUPABASE_URL="https://auth.staging.example"',
            `VITE_SUPABASE_ANON_KEY="${serviceRoleKey}"`,
            'VITE_FEATURE_SIGNUP="false"',
        ].join('\n'),
    )
    await assert.rejects(
        verifyVercelEnvironment({ directory, environment: 'staging', expected }),
        /service-role key/,
    )
})
