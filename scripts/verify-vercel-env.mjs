import { readFile } from 'node:fs/promises'
import path from 'node:path'
import { pathToFileURL } from 'node:url'

const expectedVariables = {
    VITE_APP_URL: 'APP_EXPECTED_VITE_APP_URL',
    VITE_API_URL: 'APP_EXPECTED_API_URL',
    VITE_SUPABASE_URL: 'APP_EXPECTED_SUPABASE_URL',
    VITE_FEATURE_SIGNUP: 'APP_EXPECTED_VITE_SIGNUP',
}

const parseEnvironmentFile = (contents) =>
    Object.fromEntries(
        contents
            .split(/\r?\n/)
            .map((line) => line.match(/^\s*(?:export\s+)?([A-Za-z_][A-Za-z0-9_]*)=(.*)$/))
            .filter(Boolean)
            .map(([, key, rawValue]) => {
                const value = rawValue.trim().replace(/^(['"])(.*)\1$/, '$2')
                return [key, value]
            }),
    )

export const verifyVercelEnvironment = async ({
    directory,
    environment,
    expected = process.env,
}) => {
    if (!['staging', 'production'].includes(environment)) {
        throw new Error('The expected Vercel environment must be staging or production.')
    }
    const target = environment === 'production' ? 'production' : 'preview'
    const envFile = path.join(directory, '.vercel', `.env.${target}.local`)
    let values
    try {
        values = parseEnvironmentFile(await readFile(envFile, 'utf8'))
    } catch {
        throw new Error(`Vercel did not provide the expected ${target} environment file.`)
    }

    const unexpected = Object.keys(values).filter(
        (key) =>
            key.startsWith('VITE_') &&
            !Object.hasOwn(expectedVariables, key) &&
            key !== 'VITE_SUPABASE_ANON_KEY',
    )
    if (unexpected.length) {
        throw new Error('The Vercel environment contains an unreviewed VITE_ variable.')
    }

    for (const [variable, expectedName] of Object.entries(expectedVariables)) {
        const expectedValue = expected[expectedName]
        if (!expectedValue || values[variable] !== expectedValue) {
            throw new Error(
                `Vercel ${target} ${variable} does not match the approved GitHub Environment value.`,
            )
        }
    }
    for (const variable of ['VITE_APP_URL', 'VITE_API_URL', 'VITE_SUPABASE_URL']) {
        let url
        try {
            url = new URL(values[variable])
        } catch {
            throw new Error(`Vercel ${target} ${variable} must be an absolute HTTPS URL.`)
        }
        if (url.protocol !== 'https:' || url.username || url.password || url.search || url.hash) {
            throw new Error(`Vercel ${target} ${variable} must be an absolute HTTPS URL.`)
        }
    }
    if (
        expected.APP_EXPECTED_URL &&
        new URL(values.VITE_APP_URL).origin !== new URL(expected.APP_EXPECTED_URL).origin
    ) {
        throw new Error('Vercel app URL does not match the approved deployment domain.')
    }
    if (!values.VITE_SUPABASE_ANON_KEY) {
        throw new Error('Vercel environment is missing the public Supabase anon key.')
    }

    const key = values.VITE_SUPABASE_ANON_KEY
    if (key.split('.')[1]) {
        try {
            const claims = JSON.parse(Buffer.from(key.split('.')[1], 'base64url').toString('utf8'))
            if (claims.role === 'service_role') {
                throw new Error('A Supabase service-role key is configured for browser delivery.')
            }
        } catch (error) {
            if (
                error.message === 'A Supabase service-role key is configured for browser delivery.'
            ) {
                throw error
            }
        }
    }
    return { environment, target }
}

const runCli = async () => {
    await verifyVercelEnvironment({
        directory: path.resolve(process.env.DEPLOYMENT_SOURCE_DIR ?? 'source'),
        environment: process.env.DEPLOYMENT_ENVIRONMENT,
    })
    console.log('Vercel browser configuration matches the approved environment.')
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
    runCli().catch((error) => {
        console.error(error.message)
        process.exitCode = 1
    })
}
