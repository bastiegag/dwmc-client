import { createHash } from 'node:crypto'
import { spawn } from 'node:child_process'
import { appendFile, readFile, readdir, stat, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { pathToFileURL } from 'node:url'

const cliTimeoutMs = 5 * 60_000
const smokeTimeoutMs = 15_000
const deploymentInspectionTimeoutMs = 15_000
const deploymentInspectionPollTimeoutMs = 4 * 60_000
const deploymentInspectionPollIntervalMs = 1_000
const transientStatuses = new Set([408, 425, 429, 500, 502, 503, 504])
const terminalDeploymentStatuses = new Set(['BLOCKED', 'CANCELED', 'ERROR'])
const pendingDeploymentStatuses = new Set(['BUILDING', 'INITIALIZING', 'QUEUED'])

const sha256Directory = async (directory) => {
    const hash = createHash('sha256')
    const visit = async (current, relative = '') => {
        const entries = (await readdir(current, { withFileTypes: true })).sort((a, b) =>
            a.name.localeCompare(b.name),
        )

        for (const entry of entries) {
            const relativePath = path.posix.join(relative, entry.name)
            const fullPath = path.join(current, entry.name)
            if (entry.isDirectory()) {
                await visit(fullPath, relativePath)
            } else if (entry.isFile()) {
                hash.update(relativePath)
                hash.update('\0')
                hash.update(await readFile(fullPath))
                hash.update('\0')
            }
        }
    }

    await visit(directory)
    return hash.digest('hex')
}

const findJson = (text) => {
    const start = text.indexOf('{')
    if (start < 0) return undefined
    try {
        return JSON.parse(text.slice(start))
    } catch {
        return undefined
    }
}

const runVercel = (config, args, { operation, retries = 0, timeoutMs = cliTimeoutMs } = {}) =>
    new Promise((resolve, reject) => {
        const child = spawn(
            config.vercelBinary ?? process.env.VERCEL_CLI_PATH ?? 'vercel',
            [...args, '--no-color', '--no-retry'],
            {
                cwd: config.sourceDirectory,
                env: {
                    ...process.env,
                    NO_COLOR: '1',
                    VERCEL_ORG_ID: config.orgId,
                    VERCEL_PROJECT_ID: config.projectId,
                },
                stdio: ['ignore', 'pipe', 'pipe'],
                detached: process.platform !== 'win32',
            },
        )
        let stdout = ''
        let stderr = ''
        let timedOut = false
        let settled = false
        let forceKill
        const killProcessTree = (signal) => {
            try {
                if (process.platform === 'win32') child.kill(signal)
                else process.kill(-child.pid, signal)
            } catch (error) {
                if (error.code !== 'ESRCH') child.kill(signal)
            }
        }
        const timeout = setTimeout(() => {
            timedOut = true
            killProcessTree('SIGTERM')
            forceKill = setTimeout(() => killProcessTree('SIGKILL'), 2_000)
            forceKill.unref()
        }, timeoutMs)

        const collect = (current, chunk) => {
            if (current.length < 1_000_000) return current + chunk.toString()
            return current
        }
        child.stdout.on('data', (chunk) => {
            stdout = collect(stdout, chunk)
        })
        child.stderr.on('data', (chunk) => {
            stderr = collect(stderr, chunk)
        })
        child.on('error', (error) => {
            if (settled) return
            settled = true
            clearTimeout(timeout)
            reject(new Error(`Vercel ${operation} could not start: ${error.message}`))
        })
        child.on('close', async (code) => {
            if (settled) return
            clearTimeout(timeout)
            clearTimeout(forceKill)
            if (timedOut) {
                settled = true
                reject(
                    Object.assign(
                        new Error(`Vercel ${operation} timed out after ${timeoutMs} ms.`),
                        {
                            operation,
                            stdout,
                        },
                    ),
                )
                return
            }
            const observed = findJson(stdout)
            const terminalFailure = ['ERROR', 'CANCELED', 'CANCELLED', 'FAILED'].includes(
                observed?.readyState ?? observed?.status,
            )
            if (code !== 0 && retries > 0 && !terminalFailure) {
                await new Promise((done) => setTimeout(done, 300))
                try {
                    const result = await runVercel(config, args, {
                        operation,
                        retries: retries - 1,
                        timeoutMs,
                    })
                    settled = true
                    resolve(result)
                } catch (error) {
                    settled = true
                    reject(error)
                }
                return
            }
            settled = true
            if (code !== 0) {
                reject(
                    Object.assign(new Error(`Vercel ${operation} failed (exit ${code}).`), {
                        operation,
                        stdout,
                        stderr,
                    }),
                )
                return
            }
            resolve({ stdout, stderr })
        })
    })

const safeFetch = async (url, options, attempts = 3, timeoutMs = smokeTimeoutMs) => {
    let lastError
    for (let attempt = 1; attempt <= attempts; attempt += 1) {
        try {
            const response = await fetch(url, {
                ...options,
                signal: AbortSignal.timeout(timeoutMs),
            })
            if (transientStatuses.has(response.status) && attempt < attempts) {
                await response.body?.cancel()
                await new Promise((done) => setTimeout(done, 100 * attempt))
                continue
            }
            return response
        } catch (error) {
            lastError = error
            if (attempt === attempts) break
            await new Promise((done) => setTimeout(done, 100 * attempt))
        }
    }
    throw new Error(
        `Smoke request failed after ${attempts} attempts: ${lastError?.name ?? 'network error'}`,
    )
}

const requestDeploymentSnapshot = async (
    config,
    deploymentId,
    { fetchImpl = fetch, attempts = 3, timeoutMs = deploymentInspectionTimeoutMs } = {},
) => {
    const url = new URL(
        `/v13/deployments/${encodeURIComponent(deploymentId)}`,
        'https://api.vercel.com',
    )
    url.searchParams.set('teamId', config.orgId)
    url.searchParams.set('withGitRepoInfo', 'true')

    let lastError
    let lastStatus
    for (let attempt = 1; attempt <= attempts; attempt += 1) {
        let response
        let body
        try {
            response = await fetchImpl(url, {
                method: 'GET',
                headers: {
                    accept: 'application/json',
                    authorization: `Bearer ${config.vercelToken}`,
                },
                signal: AbortSignal.timeout(timeoutMs),
            })
            body = await response.text()
            lastStatus = response.status
        } catch (error) {
            lastError = error
            if (attempt === attempts) break
            await new Promise((done) => setTimeout(done, 100 * attempt))
            continue
        }

        if (transientStatuses.has(response.status) && attempt < attempts) {
            await new Promise((done) => setTimeout(done, 100 * attempt))
            continue
        }
        if (!response.ok) {
            throw new Error(`Vercel deployment inspection returned HTTP ${lastStatus}.`)
        }

        let inspection
        try {
            inspection = JSON.parse(body)
        } catch {
            throw new Error('Vercel deployment inspection returned invalid JSON.')
        }
        if (!inspection || typeof inspection !== 'object' || Array.isArray(inspection)) {
            throw new Error('Vercel deployment inspection returned an invalid response.')
        }
        return inspection
    }

    if (lastError) {
        throw new Error(
            `Vercel deployment inspection request failed after ${attempts} attempts (${lastError.name ?? 'network error'}).`,
        )
    }
    throw new Error(`Vercel deployment inspection returned HTTP ${lastStatus}.`)
}

const captureInspection = (inspection, config) => {
    config.actualProjectId = inspection.projectId
    config.actualOrganizationId = inspection.ownerId
    config.actualTarget = inspection.target
    config.actualAliases = getAliases(inspection)
    config.deploymentStatus = inspection.readyState ?? inspection.status ?? 'unknown'
    config.actualCommit =
        inspection.meta?.githubCommitSha ?? inspection.meta?.githubCommitSHA ?? undefined
}

const verifyInspection = (inspection, config, deployment, { requireReady = true } = {}) => {
    captureInspection(inspection, config)
    if (inspection.id !== deployment.id) {
        throw new Error('Vercel deployment ID does not match the created deployment.')
    }
    if (typeof inspection.projectId !== 'string' || inspection.projectId !== config.projectId) {
        throw new Error('Vercel deployment project ID does not match the selected project.')
    }
    if (typeof inspection.ownerId !== 'string' || inspection.ownerId !== config.orgId) {
        throw new Error(
            'Vercel deployment organization ID does not match the selected organization.',
        )
    }
    if (typeof inspection.readyState !== 'string') {
        throw new Error('Vercel deployment inspection is missing its readiness state.')
    }
    if (typeof inspection.aliasAssigned !== 'boolean') {
        throw new Error('Vercel deployment inspection is missing its alias assignment state.')
    }
    if (typeof inspection.url !== 'string') {
        throw new Error('Vercel deployment inspection is missing its deployment URL.')
    }
    const reportedUrl = validateUrl(
        inspection.url.includes('://') ? inspection.url : `https://${inspection.url}`,
        'Vercel deployment URL',
    )
    if (reportedUrl.host !== deployment.url.host) {
        throw new Error('Vercel inspection returned a different deployment URL.')
    }
    if (!Object.hasOwn(inspection, 'target')) {
        throw new Error('Vercel deployment inspection is missing its target environment.')
    }
    if (
        config.target === 'production'
            ? inspection.target !== 'production'
            : ![null, 'staging'].includes(inspection.target)
    ) {
        throw new Error(`Deployment target mismatch: expected ${config.target}.`)
    }
    if (typeof config.actualCommit !== 'string') {
        throw new Error('Vercel deployment inspection is missing its requested commit metadata.')
    }
    if (config.actualCommit.toLowerCase() !== config.requestedCommit.toLowerCase()) {
        throw new Error('Vercel deployment commit does not match the requested revision.')
    }
    if (
        typeof inspection.gitSource?.sha === 'string' &&
        inspection.gitSource.sha.toLowerCase() !== config.requestedCommit.toLowerCase()
    ) {
        throw new Error('Vercel deployment Git commit does not match the requested revision.')
    }
    if (requireReady && inspection.readyState !== 'READY') {
        throw new Error(`Deployment did not reach READY (observed ${config.deploymentStatus}).`)
    }
}

const waitForDeployment = async (
    config,
    deployment,
    {
        fetchImpl = fetch,
        attempts = 3,
        requestTimeoutMs = deploymentInspectionTimeoutMs,
        pollTimeoutMs = deploymentInspectionPollTimeoutMs,
        pollIntervalMs = deploymentInspectionPollIntervalMs,
        expectedDomain,
    } = {},
) => {
    const deadline = Date.now() + pollTimeoutMs
    let inspection

    while (Date.now() <= deadline) {
        inspection = await requestDeploymentSnapshot(config, deployment.id, {
            fetchImpl,
            attempts,
            timeoutMs: requestTimeoutMs,
        })
        captureInspection(inspection, config)
        if (terminalDeploymentStatuses.has(config.deploymentStatus)) {
            throw Object.assign(
                new Error(`Deployment reached terminal status ${config.deploymentStatus}.`),
                { inspection },
            )
        }
        verifyInspection(inspection, config, deployment, { requireReady: false })
        if (inspection.readyState === 'READY') {
            if (!expectedDomain) return inspection
            if (inspection.aliasAssigned) {
                if (!getAliases(inspection).includes(expectedDomain)) {
                    throw Object.assign(
                        new Error(`Expected deployment domain ${expectedDomain} is not assigned.`),
                        { inspection },
                    )
                }
                return inspection
            }
        } else if (!pendingDeploymentStatuses.has(inspection.readyState)) {
            throw Object.assign(
                new Error(
                    `Vercel deployment returned an unsupported status (${config.deploymentStatus}).`,
                ),
                { inspection },
            )
        }
        const remaining = deadline - Date.now()
        if (remaining <= 0) break
        await new Promise((done) => setTimeout(done, Math.min(pollIntervalMs, remaining)))
    }

    throw Object.assign(
        new Error(
            `Deployment inspection timed out before READY (observed ${config.deploymentStatus}).`,
        ),
        { inspection },
    )
}

const validateUrl = (raw, label) => {
    let url
    try {
        url = new URL(raw)
    } catch {
        throw new Error(`${label} must be an absolute URL.`)
    }
    if (url.protocol !== 'https:' && !['localhost', '127.0.0.1', '::1'].includes(url.hostname)) {
        throw new Error(`${label} must use HTTPS.`)
    }
    if (url.username || url.password || url.search || url.hash) {
        throw new Error(`${label} must not include credentials, query parameters, or a fragment.`)
    }
    return url
}

const requireStatus = (response, label) => {
    if (response.status !== 200) {
        throw new Error(`${label} returned HTTP ${response.status}; expected HTTP 200.`)
    }
}

const requireContentType = (response, expected, label) => {
    if (!expected.test(response.headers.get('content-type') ?? '')) {
        throw new Error(`${label} returned an unexpected content type.`)
    }
}

const assertSameOrigin = (response, expectedOrigin, label) => {
    if (new URL(response.url).origin !== expectedOrigin) {
        throw new Error(`${label} redirected away from the configured deployment origin.`)
    }
}

const responseHeaders = (response) =>
    Object.fromEntries(
        [...response.headers.entries()].map(([key, value]) => [key.toLowerCase(), value]),
    )

const runAppSmokeTests = async (config, baseUrl) => {
    const results = {}
    const rootUrl = new URL('/', baseUrl)
    const headers = config.bypassSecret ? { 'x-vercel-protection-bypass': config.bypassSecret } : {}
    const root = await safeFetch(rootUrl, { headers })
    requireStatus(root, 'Application entry point')
    requireContentType(root, /text\/html/i, 'Application entry point')
    assertSameOrigin(root, baseUrl.origin, 'Application entry point')
    const html = await root.text()
    if (!/<html[\s>]/i.test(html)) throw new Error('Application entry point did not return HTML.')
    results.entry = 'passed'

    for (const route of ['/login', '/dashboard']) {
        const response = await safeFetch(new URL(route, baseUrl), { headers })
        requireStatus(response, `Application route ${route}`)
        requireContentType(response, /text\/html/i, `Application route ${route}`)
        assertSameOrigin(response, baseUrl.origin, `Application route ${route}`)
        if (!(await response.text()).includes('<html')) {
            throw new Error(`Application route ${route} did not return the SPA document.`)
        }
        results[`route:${route}`] = 'passed'
    }

    const requiredHeaders = {
        'x-content-type-options': 'nosniff',
        'x-frame-options': 'DENY',
        'referrer-policy': 'strict-origin-when-cross-origin',
        'permissions-policy': 'camera=(), geolocation=(), microphone=()',
        'strict-transport-security': 'max-age=31536000',
    }
    const headersSeen = responseHeaders(root)
    for (const [name, expected] of Object.entries(requiredHeaders)) {
        if (!headersSeen[name]?.toLowerCase().includes(expected.toLowerCase())) {
            throw new Error(`Application security header ${name} is missing or incorrect.`)
        }
    }
    results.securityHeaders = 'passed'

    const appOrigins = {
        api: config.expectedApiUrl,
        auth: config.expectedSupabaseUrl,
    }
    const scriptSources = [...html.matchAll(/<script\b[^>]*\bsrc=["']([^"']+)["']/gi)].map(
        (match) => match[1],
    )
    const stylesheetSources = [
        ...html.matchAll(/<link\b[^>]*\brel=["']stylesheet["'][^>]*\bhref=["']([^"']+)["']/gi),
    ].map((match) => match[1])
    if (!scriptSources.length || !stylesheetSources.length) {
        throw new Error('Application entry point is missing script or stylesheet assets.')
    }
    const assetUrls = [...scriptSources, ...stylesheetSources].map((src) => new URL(src, rootUrl))
    const assetBodies = []
    for (const assetUrl of assetUrls) {
        const response = await safeFetch(assetUrl, { headers })
        requireStatus(response, `Application asset ${assetUrl.pathname}`)
        requireContentType(
            response,
            assetUrl.pathname.endsWith('.css') ? /text\/css/i : /javascript|ecmascript/i,
            `Application asset ${assetUrl.pathname}`,
        )
        assertSameOrigin(response, baseUrl.origin, 'Application asset')
        assetBodies.push(await response.text())
    }
    const bundle = assetBodies.join('\n')
    for (const [name, value] of Object.entries(appOrigins)) {
        if (!value || !bundle.includes(value)) {
            throw new Error(
                `The compiled application does not contain the expected ${name} configuration.`,
            )
        }
    }
    if (config.forbiddenApiUrl && bundle.includes(config.forbiddenApiUrl)) {
        config.oppositeEnvironmentChecks.api = { status: 'failed' }
        throw new Error('The compiled application contains the other environment API URL.')
    }
    if (config.forbiddenApiUrl) {
        config.oppositeEnvironmentChecks.api = { status: 'passed' }
    }
    if (config.forbiddenSupabaseUrl && bundle.includes(config.forbiddenSupabaseUrl)) {
        config.oppositeEnvironmentChecks.supabase = { status: 'failed' }
        throw new Error('The compiled application contains the other environment Auth URL.')
    }
    if (config.forbiddenSupabaseUrl) {
        config.oppositeEnvironmentChecks.supabase = { status: 'passed' }
    }
    results.assetsAndEnvironment = 'passed'
    return results
}

const runStorybookSmokeTests = async (config, baseUrl) => {
    const results = {}
    const headers = config.bypassSecret ? { 'x-vercel-protection-bypass': config.bypassSecret } : {}
    const root = await safeFetch(new URL('/', baseUrl), { headers })
    requireStatus(root, 'Storybook entry point')
    assertSameOrigin(root, baseUrl.origin, 'Storybook entry point')
    const html = await root.text()
    if (!/<html[\s>]/i.test(html)) throw new Error('Storybook entry point did not return HTML.')
    const headersSeen = responseHeaders(root)
    const csp = headersSeen['content-security-policy'] ?? ''
    for (const directive of ["default-src 'self'", "frame-ancestors 'self'", "script-src 'self'"]) {
        if (!csp.includes(directive)) {
            throw new Error(`Storybook Content-Security-Policy is missing ${directive}.`)
        }
    }
    for (const [name, expected] of Object.entries({
        'x-content-type-options': 'nosniff',
        'x-frame-options': 'SAMEORIGIN',
        'referrer-policy': 'strict-origin-when-cross-origin',
        'permissions-policy': 'camera=(), geolocation=(), microphone=()',
    })) {
        if (!headersSeen[name]?.toLowerCase().includes(expected.toLowerCase())) {
            throw new Error(`Storybook security header ${name} is missing or incorrect.`)
        }
    }
    results.entryAndSecurityHeaders = 'passed'

    const indexResponse = await safeFetch(new URL('/index.json', baseUrl), { headers })
    requireStatus(indexResponse, 'Storybook story index')
    const storyIndex = await indexResponse.json()
    const story = Object.entries(storyIndex.entries ?? {}).find(
        ([, entry]) => entry.type === 'story',
    )
    if (!story) throw new Error('Storybook story index contains no representative story.')
    const storyUrl = new URL('/iframe.html', baseUrl)
    storyUrl.searchParams.set('id', story[0])
    storyUrl.searchParams.set('viewMode', 'story')
    const storyResponse = await safeFetch(storyUrl, { headers })
    requireStatus(storyResponse, 'Representative Storybook iframe')
    assertSameOrigin(storyResponse, baseUrl.origin, 'Representative Storybook iframe')
    const iframe = await storyResponse.text()
    const scriptSource = iframe.match(/<script\b[^>]*\bsrc=["']([^"']+)["']/i)?.[1]
    if (!scriptSource) throw new Error('Representative Storybook iframe has no script asset.')
    const assetUrl = new URL(scriptSource, storyUrl)
    const assetResponse = await safeFetch(assetUrl, { headers })
    requireStatus(assetResponse, 'Storybook preview script')
    if (!/javascript|ecmascript/i.test(assetResponse.headers.get('content-type') ?? '')) {
        throw new Error('Storybook preview asset did not return JavaScript.')
    }
    await assetResponse.arrayBuffer()
    results.representativeStoryAndAsset = 'passed'
    return results
}

const loadConfig = () => {
    const environment = process.env.DEPLOYMENT_ENVIRONMENT
    const project = process.env.DEPLOYMENT_PROJECT
    const projectSuffix =
        project === 'app' ? 'APP' : project === 'storybook' ? 'STORYBOOK' : undefined
    const expectedUrl = projectSuffix ? process.env[`${projectSuffix}_EXPECTED_URL`] : undefined
    const sourceDirectory = path.resolve(process.env.DEPLOYMENT_SOURCE_DIR ?? 'source')
    const outputDirectory = path.join(sourceDirectory, '.vercel/output')
    const config = {
        artifactHash: undefined,
        bypassSecret: projectSuffix
            ? process.env[`VERCEL_PROTECTION_BYPASS_${projectSuffix}`]
            : undefined,
        deploymentId: undefined,
        deploymentStatus: 'not-started',
        environment,
        expectedApiUrl: process.env.APP_EXPECTED_API_URL,
        expectedSupabaseUrl: process.env.APP_EXPECTED_SUPABASE_URL,
        forbiddenApiUrl: process.env.APP_FORBIDDEN_API_URL,
        forbiddenSupabaseUrl: process.env.APP_FORBIDDEN_SUPABASE_URL,
        vercelToken: process.env.VERCEL_TOKEN,
        oppositeEnvironmentChecks:
            project === 'app'
                ? {
                      api: process.env.APP_FORBIDDEN_API_URL
                          ? { status: 'not-run' }
                          : {
                                status: 'not-performed',
                                reason: 'APP_FORBIDDEN_API_URL is not configured.',
                            },
                      supabase: process.env.APP_FORBIDDEN_SUPABASE_URL
                          ? { status: 'not-run' }
                          : {
                                status: 'not-performed',
                                reason: 'APP_FORBIDDEN_SUPABASE_URL is not configured.',
                            },
                  }
                : {
                      api: { status: 'not-applicable' },
                      supabase: { status: 'not-applicable' },
                  },
        orgId: process.env.VERCEL_ORG_ID,
        project,
        projectId: projectSuffix ? process.env[`VERCEL_PROJECT_ID_${projectSuffix}`] : undefined,
        requestedCommit: process.env.DEPLOYMENT_COMMIT_SHA,
        sourceDirectory,
        target: environment === 'production' ? 'production' : 'preview',
        expectedUrl: expectedUrl ? validateUrl(expectedUrl, 'Expected deployment URL') : undefined,
        smokeTests: {},
        actualCommit: undefined,
        actualOrganizationId: undefined,
        actualProjectId: undefined,
        failure: undefined,
    }

    if (!['staging', 'production'].includes(environment)) {
        throw new Error('DEPLOYMENT_ENVIRONMENT must be staging or production.')
    }
    if (
        !projectSuffix ||
        !config.projectId ||
        !config.orgId ||
        !process.env.VERCEL_TOKEN ||
        !process.env.VERCEL_PROJECT_ID
    ) {
        throw new Error(
            'Vercel project ID, organization ID, and deployment credentials are required.',
        )
    }
    if (process.env.VERCEL_PROJECT_ID !== config.projectId) {
        throw new Error(`VERCEL_PROJECT_ID does not match the configured ${project} project ID.`)
    }
    if (!/^[a-f0-9]{40}$/i.test(config.requestedCommit ?? '')) {
        throw new Error('DEPLOYMENT_COMMIT_SHA must be a full commit SHA.')
    }
    if (!config.expectedUrl) {
        throw new Error(`The ${project} expected public URL is not configured.`)
    }
    if (project === 'app' && (!config.expectedApiUrl || !config.expectedSupabaseUrl)) {
        throw new Error('Expected API and Supabase Auth URLs are required for app smoke tests.')
    }
    if (
        project === 'app' &&
        environment === 'production' &&
        (!config.forbiddenApiUrl || !config.forbiddenSupabaseUrl)
    ) {
        throw new Error(
            'Production application deployments require both opposite-environment API and Supabase URLs.',
        )
    }
    if (
        project === 'app' &&
        new URL(process.env.APP_EXPECTED_VITE_APP_URL).origin !== config.expectedUrl.origin
    ) {
        throw new Error('VITE_APP_URL must match the intended application deployment origin.')
    }

    config.vercelBinary = path.resolve(
        process.env.VERCEL_CLI_PATH || path.join(sourceDirectory, 'node_modules/.bin/vercel'),
    )
    config.outputDirectory = outputDirectory
    return config
}

const parseDeployment = (result) => {
    const deployment = findJson(result.stdout)
    const url = deployment?.url
    if (!url || !deployment.id) {
        throw new Error('Vercel did not return a deployment ID and URL.')
    }
    return {
        id: deployment.id,
        url: validateUrl(url.includes('://') ? url : `https://${url}`, 'Deployment URL'),
    }
}

const getAliases = (deployment) => {
    const aliases = deployment.aliases ?? deployment.alias ?? []
    return (Array.isArray(aliases) ? aliases : [aliases])
        .filter((alias) => typeof alias === 'string')
        .map((alias) => {
            try {
                return new URL(alias.includes('://') ? alias : `https://${alias}`).hostname
            } catch {
                return alias
            }
        })
}

const run = async () => {
    let config
    let cliError
    let reportPath
    try {
        config = loadConfig()
        reportPath = path.resolve(
            process.env.DEPLOYMENT_RESULT_PATH ??
                `deployment-result-${config.environment}-${config.project}.json`,
        )
        const outputStats = await stat(config.outputDirectory)
        if (!outputStats.isDirectory()) throw new Error('Vercel prebuilt output is missing.')
        config.artifactHash = await sha256Directory(config.outputDirectory)

        const createArgs = [
            'deploy',
            '--prebuilt',
            '--yes',
            '--json',
            '--meta',
            'githubDeployment=1',
            '--meta',
            `githubCommitRef=${config.environment === 'production' ? 'main' : 'staging'}`,
            '--meta',
            `githubCommitSha=${config.requestedCommit}`,
        ]
        if (config.target === 'preview') createArgs.push('--environment=preview')
        else createArgs.push('--prod', '--skip-domain')

        config.deploymentStatus = 'creation-requested'
        let creation
        try {
            creation = await runVercel(config, createArgs, {
                operation: 'deployment creation',
                retries: 0,
            })
        } catch (error) {
            cliError = error
            config.deploymentStatus = 'creation-outcome-unknown'
            throw new Error(
                'Deployment creation outcome is unknown; inspect Vercel for the requested commit before retrying.',
            )
        }

        const deployment = parseDeployment(creation)
        config.deploymentId = deployment.id
        config.deploymentStatus = 'inspection-requested'
        const inspection = await waitForDeployment(config, deployment, {
            expectedDomain: config.target === 'preview' ? config.expectedUrl.hostname : undefined,
        })
        verifyInspection(inspection, config, deployment)

        if (config.target === 'production') {
            config.smokeTests = await runAppOrStorybookSmoke(config, deployment.url)
            try {
                await runVercel(
                    config,
                    ['promote', deployment.url.href, '--yes', '--json', '--timeout=4m'],
                    { operation: 'production promotion', retries: 0 },
                )
            } catch (error) {
                cliError = error
                throw new Error(
                    'Production promotion outcome is unknown; verify domain assignment in Vercel before retrying.',
                )
            }
        }

        const finalInspection =
            config.target === 'production'
                ? await waitForDeployment(config, deployment, {
                      expectedDomain: config.expectedUrl.hostname,
                  })
                : inspection
        verifyInspection(finalInspection, config, deployment)
        const expectedDomain = config.expectedUrl.hostname
        if (finalInspection.aliasAssigned !== true) {
            throw new Error('Vercel has not confirmed deployment alias assignment.')
        }
        config.actualAliases = getAliases(finalInspection)
        if (!config.actualAliases.includes(expectedDomain)) {
            throw new Error(`Expected deployment domain ${expectedDomain} is not assigned.`)
        }
        config.smokeTests = await runAppOrStorybookSmoke(config, config.expectedUrl)
        config.deploymentStatus = 'READY'
    } catch (error) {
        if (!config) {
            console.error(error.message)
            process.exitCode = 1
            return
        }
        if (error.inspection) captureInspection(error.inspection, config)
        if (
            config.deploymentId &&
            config.deploymentStatus === 'inspection-requested' &&
            !error.inspection
        ) {
            config.deploymentStatus = 'inspection-failed'
        }
        config.failure = cliError ? `${error.message} (${cliError.message})` : error.message
        if (error.operation === 'deployment creation') {
            config.deploymentStatus = 'creation-outcome-unknown'
        }
        cliError ??= error
    }

    if (config) {
        const report = {
            targetEnvironment: config.environment,
            project: config.project,
            targetVercelOrganizationId: config.orgId,
            targetVercelProjectId: config.projectId,
            requestedCommitSha: config.requestedCommit,
            actualDeployedCommitSha: config.actualCommit ?? null,
            actualVercelOrganizationId: config.actualOrganizationId ?? null,
            actualVercelProjectId: config.actualProjectId ?? null,
            actualVercelTarget:
                config.actualTarget === undefined ? 'unavailable' : config.actualTarget,
            assignedDomains: config.actualAliases ?? [],
            artifactSha256: config.artifactHash ?? null,
            vercelDeploymentId: config.deploymentId ?? null,
            deploymentStatus: config.deploymentStatus,
            expectedDomain: config.expectedUrl?.hostname ?? null,
            smokeTests: config.smokeTests,
            oppositeEnvironmentChecks: config.oppositeEnvironmentChecks,
            result: config.failure ? 'failed' : 'passed',
            failure: config.failure,
        }
        reportPath ??= path.resolve(
            process.env.DEPLOYMENT_RESULT_PATH ??
                `deployment-result-${config.environment}-${config.project}.json`,
        )
        await writeFile(reportPath, `${JSON.stringify(report, null, 2)}\n`)
        const summaryPath = process.env.GITHUB_STEP_SUMMARY
        if (summaryPath) {
            await appendFile(
                summaryPath,
                [
                    `## Vercel ${config.project} deployment`,
                    '',
                    `- Target environment: ${report.targetEnvironment}`,
                    `- Target Vercel organization: ${report.targetVercelOrganizationId}`,
                    `- Target Vercel project: ${report.targetVercelProjectId}`,
                    `- Requested commit SHA: ${report.requestedCommitSha}`,
                    `- Actual deployed commit SHA: ${report.actualDeployedCommitSha ?? 'unavailable'}`,
                    `- Actual Vercel organization: ${report.actualVercelOrganizationId ?? 'unavailable'}`,
                    `- Actual Vercel project: ${report.actualVercelProjectId ?? 'unavailable'}`,
                    `- Actual Vercel target: ${report.actualVercelTarget === null ? 'null (Preview)' : report.actualVercelTarget}`,
                    `- Vercel deployment ID: ${report.vercelDeploymentId ?? 'unknown'}`,
                    `- Deployment status: ${report.deploymentStatus}`,
                    `- Assigned domains: ${report.assignedDomains.join(', ') || 'none'}`,
                    `- Artifact SHA-256: ${report.artifactSha256 ?? 'unavailable'}`,
                    `- Expected domain: ${report.expectedDomain ?? 'unconfigured'}`,
                    `- Smoke tests: ${JSON.stringify(report.smokeTests) || 'not run'}`,
                    `- Opposite-environment URL checks: ${JSON.stringify(report.oppositeEnvironmentChecks)}`,
                    `- Result: ${report.result}`,
                    report.failure ? `- Failure: ${report.failure}` : '',
                    '',
                ]
                    .filter(Boolean)
                    .join('\n') + '\n',
            )
        }
        if (config.failure) {
            console.error(config.failure)
            if (cliError?.operation === 'deployment creation') {
                console.error(
                    'Do not rerun until the Vercel project has been reconciled for this commit.',
                )
            }
            process.exitCode = 1
        }
    }
}

const runAppOrStorybookSmoke = (config, url) =>
    config.project === 'app' ? runAppSmokeTests(config, url) : runStorybookSmokeTests(config, url)

export const deploymentHelpers = {
    getAliases,
    runAppSmokeTests,
    runStorybookSmokeTests,
    runVercel,
    safeFetch,
    requestDeploymentSnapshot,
    sha256Directory,
    validateUrl,
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
    run().catch((error) => {
        console.error(error.message)
        process.exitCode = 1
    })
}
