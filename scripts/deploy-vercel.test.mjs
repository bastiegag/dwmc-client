import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { mkdtemp, mkdir, readFile, rm, writeFile } from 'node:fs/promises'
import http from 'node:http'
import os from 'node:os'
import path from 'node:path'
import test from 'node:test'
import { fileURLToPath } from 'node:url'

import { deploymentHelpers } from './deploy-vercel.mjs'

const repositoryRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const deployScript = path.join(repositoryRoot, 'scripts/deploy-vercel.mjs')
const finalizeReportScript = path.join(repositoryRoot, 'scripts/finalize-vercel-report.mjs')
const deployWorkflow = path.join(repositoryRoot, '.github/workflows/vercel-deploy.yml')
const commitSha = 'a'.repeat(40)
const secret = 'synthetic-vercel-token-never-print'

const startServer = async (project, { missingDashboard = false, appBundle } = {}) => {
    const requests = []
    const appHtml =
        '<!doctype html><html><head><link rel="stylesheet" href="/assets/index.css"></head><body><script src="/assets/index.js"></script></body></html>'
    const server = http.createServer((request, response) => {
        requests.push({
            path: request.url,
            bypass: request.headers['x-vercel-protection-bypass'],
        })
        const headers = {
            'Content-Security-Policy':
                "default-src 'self'; script-src 'self' 'sha256-test'; frame-ancestors 'self'",
            'Permissions-Policy': 'camera=(), geolocation=(), microphone=()',
            'Referrer-Policy': 'strict-origin-when-cross-origin',
            'Strict-Transport-Security': 'max-age=31536000',
            'X-Content-Type-Options': 'nosniff',
            'X-Frame-Options': project === 'app' ? 'DENY' : 'SAMEORIGIN',
        }
        const url = new URL(request.url, 'http://127.0.0.1')
        if (!request.headers['x-vercel-protection-bypass']) {
            response.writeHead(401, headers)
            response.end('deployment protection required')
            return
        }
        if (missingDashboard && url.pathname === '/dashboard') {
            response.writeHead(404, headers)
            response.end('not found')
            return
        }
        if (project === 'storybook' && url.pathname === '/index.json') {
            response.writeHead(200, { ...headers, 'content-type': 'application/json' })
            response.end(JSON.stringify({ entries: { 'button--primary': { type: 'story' } } }))
            return
        }
        if (project === 'storybook' && url.pathname === '/iframe.html') {
            response.writeHead(200, { ...headers, 'content-type': 'text/html' })
            response.end('<html><script src="/assets/iframe.js"></script></html>')
            return
        }
        if (url.pathname.endsWith('.js')) {
            response.writeHead(200, { ...headers, 'content-type': 'text/javascript' })
            response.end(
                project === 'app'
                    ? (appBundle ?? 'https://api.staging.example https://auth.staging.example')
                    : 'window.storybook = true',
            )
            return
        }
        if (url.pathname.endsWith('.css')) {
            response.writeHead(200, { ...headers, 'content-type': 'text/css' })
            response.end('body { color: black }')
            return
        }
        response.writeHead(200, { ...headers, 'content-type': 'text/html' })
        response.end(appHtml)
    })
    server.listen(0, '127.0.0.1')
    await once(server, 'listening')
    const address = server.address()
    return {
        requests,
        url: `http://127.0.0.1:${address.port}/`,
        close: () =>
            new Promise((resolve, reject) =>
                server.close((error) => (error ? reject(error) : resolve())),
            ),
    }
}

const createSandbox = async (project, { missingDashboard = false, appBundle } = {}) => {
    const directory = await mkdtemp(path.join(os.tmpdir(), 'vercel-deploy-test-'))
    const sourceDirectory = path.join(directory, 'source')
    const cliDirectory = path.join(directory, 'bin')
    await mkdir(path.join(sourceDirectory, '.vercel/output'), { recursive: true })
    await mkdir(cliDirectory, { recursive: true })
    await writeFile(path.join(sourceDirectory, '.vercel/output/config.json'), '{"version":3}')

    const cliLog = path.join(directory, 'cli.jsonl')
    const targetLog = path.join(directory, 'targets.jsonl')
    const apiLog = path.join(directory, 'vercel-api.jsonl')
    const apiMock = path.join(directory, 'mock-vercel-api.mjs')
    await writeFile(
        apiMock,
        `import fs from 'node:fs'
const originalFetch = globalThis.fetch
let requestIndex = 0
globalThis.fetch = async (input, init = {}) => {
  const url = new URL(input)
  if (url.origin !== 'https://api.vercel.com') return originalFetch(input, init)
  const authorization = new Headers(init.headers).get('authorization')
  fs.appendFileSync(process.env.MOCK_API_LOG, JSON.stringify({
    url: url.href,
    method: init.method || 'GET',
    authorizationPresent: Boolean(authorization),
    authorization: authorization || null
  }) + '\\n')
  const sequence = JSON.parse(process.env.MOCK_API_SEQUENCE || '[]')
  const item = sequence[Math.min(requestIndex++, sequence.length - 1)] || {}
  if (item.delayMs) {
    await new Promise((resolve, reject) => {
      const timer = setTimeout(resolve, item.delayMs)
      init.signal?.addEventListener('abort', () => {
        clearTimeout(timer)
        reject(new DOMException('Request aborted', 'AbortError'))
      }, { once: true })
    })
  }
  const expectedUrl = process.env.APP_EXPECTED_URL || process.env.STORYBOOK_EXPECTED_URL
  const target = process.env.MOCK_TARGET === 'null'
    ? null
    : process.env.MOCK_TARGET || (process.env.DEPLOYMENT_ENVIRONMENT === 'production' ? 'production' : null)
  const body = item.body || {
    id: item.id || 'dpl_synthetic',
    ownerId: item.ownerId || process.env.MOCK_INSPECT_OWNER_ID || process.env.VERCEL_ORG_ID,
    projectId: item.projectId || process.env.MOCK_INSPECT_PROJECT_ID || process.env.VERCEL_PROJECT_ID,
    url: item.url || process.env.MOCK_DEPLOYMENT_URL,
    readyState: item.readyState || process.env.MOCK_READY_STATE || 'READY',
    target: Object.hasOwn(item, 'target') ? item.target : target,
    aliasAssigned: item.aliasAssigned ?? process.env.MOCK_ALIAS_ASSIGNED !== 'false',
    alias: item.alias || (process.env.MOCK_ALIASES
      ? JSON.parse(process.env.MOCK_ALIASES)
      : [new URL(expectedUrl).hostname]),
    meta: item.meta || {
      githubCommitSha: process.env.MOCK_COMMIT_SHA || process.env.DEPLOYMENT_COMMIT_SHA
    },
    ...(item.gitSource ? { gitSource: item.gitSource } : {})
  }
  for (const field of (process.env.MOCK_OMIT_FIELDS || '').split(',').filter(Boolean)) {
    delete body[field]
  }
  return new Response(JSON.stringify(body), {
    status: item.status || 200,
    headers: { 'content-type': 'application/json' }
  })
}
`,
    )
    const vercelCli = path.join(cliDirectory, 'vercel')
    await writeFile(
        vercelCli,
        `#!/usr/bin/env node
const fs = require('node:fs')
const args = process.argv.slice(2)
fs.appendFileSync(process.env.MOCK_CLI_LOG, JSON.stringify(args) + '\\n')
fs.appendFileSync(process.env.MOCK_TARGET_LOG, JSON.stringify({
  orgId: process.env.VERCEL_ORG_ID,
  projectId: process.env.VERCEL_PROJECT_ID
}) + '\\n')
if (args[0] === 'deploy') {
  if (process.env.MOCK_DEPLOY_FAILURE === 'true') process.exit(7)
  console.log(JSON.stringify({
    id: 'dpl_synthetic',
    url: process.env.MOCK_DEPLOYMENT_URL,
    name: process.env.DEPLOYMENT_PROJECT,
    projectId: process.env.VERCEL_PROJECT_ID,
    target: process.env.DEPLOYMENT_ENVIRONMENT === 'production' ? 'production' : null,
    readyState: 'READY',
    inspectorUrl: 'https://vercel.com/team-synthetic/project-synthetic/dpl_synthetic'
  }))
  process.exit(0)
}
if (args[0] === 'promote') {
  console.log(JSON.stringify({ status: 'promoted' }))
  process.exit(0)
}
process.exit(9)
`,
        { mode: 0o755 },
    )

    const server = await startServer(project, { missingDashboard, appBundle })
    const expectedUrl = server.url
    const environment = {
        VERCEL_CLI_PATH: vercelCli,
        DEPLOYMENT_ENVIRONMENT: 'staging',
        DEPLOYMENT_PROJECT: project,
        DEPLOYMENT_COMMIT_SHA: commitSha,
        DEPLOYMENT_SOURCE_DIR: sourceDirectory,
        DEPLOYMENT_RESULT_PATH: path.join(directory, 'deployment-result.json'),
        VERCEL_ORG_ID: 'team_synthetic',
        VERCEL_PROJECT_ID_APP: 'prj_app_synthetic',
        VERCEL_PROJECT_ID_STORYBOOK: 'prj_storybook_synthetic',
        VERCEL_PROJECT_ID: project === 'app' ? 'prj_app_synthetic' : 'prj_storybook_synthetic',
        VERCEL_TOKEN: secret,
        VERCEL_PROTECTION_BYPASS_APP: 'synthetic-app-bypass',
        VERCEL_PROTECTION_BYPASS_STORYBOOK: 'synthetic-storybook-bypass',
        MOCK_DEPLOYMENT_URL: expectedUrl,
        APP_EXPECTED_URL: expectedUrl,
        STORYBOOK_EXPECTED_URL: expectedUrl,
        APP_EXPECTED_VITE_APP_URL: expectedUrl,
        APP_EXPECTED_API_URL: 'https://api.staging.example',
        APP_EXPECTED_SUPABASE_URL: 'https://auth.staging.example',
        APP_FORBIDDEN_API_URL: 'https://api.production.example',
        APP_FORBIDDEN_SUPABASE_URL: 'https://auth.production.example',
        MOCK_CLI_LOG: cliLog,
        MOCK_TARGET_LOG: targetLog,
        MOCK_API_LOG: apiLog,
        GITHUB_STEP_SUMMARY: path.join(directory, 'summary.md'),
    }
    return {
        cliLog,
        targetLog,
        apiLog,
        apiMock,
        directory,
        environment,
        server,
        async cleanup() {
            await server.close()
            await rm(directory, { recursive: true, force: true })
        },
    }
}

const execute = (sandbox, environmentOverrides = {}, unsetEnvironmentVariables = []) =>
    new Promise(async (resolve, reject) => {
        const environment = { ...process.env, ...sandbox.environment, ...environmentOverrides }
        for (const variable of unsetEnvironmentVariables) delete environment[variable]
        const child = spawn(process.execPath, ['--import', sandbox.apiMock, deployScript], {
            cwd: repositoryRoot,
            env: environment,
            stdio: ['ignore', 'pipe', 'pipe'],
        })
        let stdout = ''
        let stderr = ''
        child.stdout.on('data', (chunk) => (stdout += chunk))
        child.stderr.on('data', (chunk) => (stderr += chunk))
        child.on('error', reject)
        child.on('close', (code) => resolve({ code, stderr, stdout }))
    })

const readReport = async (sandbox) =>
    JSON.parse(await readFile(sandbox.environment.DEPLOYMENT_RESULT_PATH, 'utf8'))

const readApiRequests = async (sandbox) =>
    (await readFile(sandbox.apiLog, 'utf8'))
        .trim()
        .split('\n')
        .map((line) => JSON.parse(line))

test('fallback deployment reports identify unavailable target and aliases', async (t) => {
    const directory = await mkdtemp(path.join(os.tmpdir(), 'vercel-report-test-'))
    const reportPath = path.join(directory, 'deployment-result.json')
    const summaryPath = path.join(directory, 'summary.md')
    t.after(() => rm(directory, { recursive: true, force: true }))

    const child = spawn(process.execPath, [finalizeReportScript], {
        cwd: repositoryRoot,
        env: {
            ...process.env,
            DEPLOYMENT_RESULT_PATH: reportPath,
            DEPLOYMENT_ENVIRONMENT: 'staging',
            DEPLOYMENT_PROJECT: 'app',
            DEPLOYMENT_COMMIT_SHA: commitSha,
            VERCEL_ORG_ID: 'team_synthetic',
            VERCEL_PROJECT_ID: 'prj_app_synthetic',
            APP_EXPECTED_URL: 'https://app.staging.example',
            GITHUB_STEP_SUMMARY: summaryPath,
        },
        stdio: ['ignore', 'ignore', 'pipe'],
    })
    let stderr = ''
    child.stderr.on('data', (chunk) => (stderr += chunk))
    const code = await new Promise((resolve, reject) => {
        child.on('error', reject)
        child.on('close', resolve)
    })
    assert.equal(code, 0, stderr)

    const report = JSON.parse(await readFile(reportPath, 'utf8'))
    const summary = await readFile(summaryPath, 'utf8')
    assert.equal(report.actualVercelTarget, 'unavailable')
    assert.deepEqual(report.assignedDomains, [])
    assert.match(summary, /Actual Vercel target: unavailable/)
    assert.match(summary, /Assigned domains: none/)
})

test('both deployment jobs select their own Vercel project through environment IDs without linking', async () => {
    const workflow = await readFile(deployWorkflow, 'utf8')
    const applicationJob = workflow.slice(
        workflow.indexOf('    deploy-application:'),
        workflow.indexOf('    deploy-storybook:'),
    )
    const storybookJob = workflow.slice(workflow.indexOf('    deploy-storybook:'))

    assert.match(applicationJob, /VERCEL_PROJECT_ID: \$\{\{ vars\.VERCEL_PROJECT_ID_APP \}\}/)
    assert.match(storybookJob, /VERCEL_PROJECT_ID: \$\{\{ vars\.VERCEL_PROJECT_ID_STORYBOOK \}\}/)
    assert.doesNotMatch(workflow, /vercel link\b/)
    assert.match(applicationJob, /VERCEL_CLI_PATH" pull/)
    assert.match(applicationJob, /VERCEL_CLI_PATH" build/)
})

test('the executable deployment entry point deploys a validated prebuilt app and reports smoke tests without credentials', async (t) => {
    const sandbox = await createSandbox('app')
    t.after(() => sandbox.cleanup())

    const result = await execute(sandbox)
    const report = await readReport(sandbox)
    assert.equal(result.code, 0, `${result.stderr}\n${report.failure}`)
    const calls = (await readFile(sandbox.cliLog, 'utf8'))
        .trim()
        .split('\n')
        .map((line) => JSON.parse(line))

    assert.equal(report.result, 'passed')
    assert.equal(report.targetVercelOrganizationId, 'team_synthetic')
    assert.equal(report.targetVercelProjectId, 'prj_app_synthetic')
    assert.equal(report.requestedCommitSha, commitSha)
    assert.equal(report.actualDeployedCommitSha, commitSha)
    assert.equal(report.actualVercelOrganizationId, 'team_synthetic')
    assert.equal(report.actualVercelProjectId, 'prj_app_synthetic')
    assert.equal(report.vercelDeploymentId, 'dpl_synthetic')
    assert.equal(report.deploymentStatus, 'READY')
    assert.match(report.artifactSha256, /^[a-f0-9]{64}$/)
    assert.deepEqual(report.smokeTests, {
        entry: 'passed',
        'route:/login': 'passed',
        'route:/dashboard': 'passed',
        securityHeaders: 'passed',
        assetsAndEnvironment: 'passed',
    })
    assert.deepEqual(report.oppositeEnvironmentChecks, {
        api: { status: 'passed' },
        supabase: { status: 'passed' },
    })
    assert.equal(calls.filter((args) => args[0] === 'deploy').length, 1)
    assert.equal(calls.filter((args) => args[0] === 'inspect').length, 0)
    assert.equal(
        calls.some((args) => args[0] === 'link'),
        false,
    )
    assert(!calls.flat().includes('--project'))
    assert(!calls.flat().includes('--scope'))
    assert(calls[0].includes('--prebuilt'))
    assert(calls[0].includes('--environment=preview'))
    assert(calls[0].includes(`githubCommitSha=${commitSha}`))
    assert(!calls.flat().some((argument) => argument.includes(secret)))
    assert(!JSON.stringify(report).includes(secret))
    assert(!result.stdout.includes(secret))
    assert(sandbox.server.requests.every((request) => request.bypass === 'synthetic-app-bypass'))
    const apiRequests = await readApiRequests(sandbox)
    assert.equal(apiRequests.length, 1)
    assert.equal(apiRequests[0].method, 'GET')
    assert.equal(new URL(apiRequests[0].url).pathname, '/v13/deployments/dpl_synthetic')
    assert.equal(new URL(apiRequests[0].url).searchParams.get('teamId'), 'team_synthetic')
    assert.equal(new URL(apiRequests[0].url).searchParams.get('withGitRepoInfo'), 'true')
    assert.equal(apiRequests[0].authorization, `Bearer ${secret}`)
    const targets = (await readFile(sandbox.targetLog, 'utf8'))
        .trim()
        .split('\n')
        .map((line) => JSON.parse(line))
    assert(targets.every((target) => target.orgId === 'team_synthetic'))
    assert(targets.every((target) => target.projectId === 'prj_app_synthetic'))
})

test('staging succeeds without unprovisioned opposite-environment URLs and reports skipped checks', async (t) => {
    const sandbox = await createSandbox('app')
    t.after(() => sandbox.cleanup())

    const result = await execute(sandbox, {}, [
        'APP_FORBIDDEN_API_URL',
        'APP_FORBIDDEN_SUPABASE_URL',
    ])
    const report = await readReport(sandbox)
    const summary = await readFile(sandbox.environment.GITHUB_STEP_SUMMARY, 'utf8')

    assert.equal(result.code, 0, `${result.stderr}\n${report.failure}`)
    assert.deepEqual(report.oppositeEnvironmentChecks, {
        api: {
            status: 'not-performed',
            reason: 'APP_FORBIDDEN_API_URL is not configured.',
        },
        supabase: {
            status: 'not-performed',
            reason: 'APP_FORBIDDEN_SUPABASE_URL is not configured.',
        },
    })
    assert.match(summary, /Opposite-environment URL checks:.*not-performed/)
})

test('configured forbidden URLs are rejected even when the other opposite-environment URL is absent', async (t) => {
    for (const [variable, unsetVariable, key] of [
        ['APP_FORBIDDEN_API_URL', 'APP_FORBIDDEN_SUPABASE_URL', 'api'],
        ['APP_FORBIDDEN_SUPABASE_URL', 'APP_FORBIDDEN_API_URL', 'supabase'],
    ]) {
        const forbiddenUrl =
            variable === 'APP_FORBIDDEN_API_URL'
                ? 'https://api.production.example'
                : 'https://auth.production.example'
        const sandbox = await createSandbox('app', {
            appBundle: `https://api.staging.example https://auth.staging.example ${forbiddenUrl}`,
        })
        t.after(() => sandbox.cleanup())

        const result = await execute(sandbox, {}, [unsetVariable])
        const report = await readReport(sandbox)

        assert.equal(result.code, 1)
        assert.equal(report.oppositeEnvironmentChecks[key].status, 'failed')
        assert.match(report.failure, /compiled application contains the other environment/)
    }
})

test('production app deployments still require both opposite-environment URLs', async (t) => {
    for (const variable of ['APP_FORBIDDEN_API_URL', 'APP_FORBIDDEN_SUPABASE_URL']) {
        const sandbox = await createSandbox('app')
        t.after(() => sandbox.cleanup())

        const result = await execute(sandbox, {
            DEPLOYMENT_ENVIRONMENT: 'production',
            [variable]: '',
        })

        assert.equal(result.code, 1)
        assert.match(
            result.stderr,
            /Production application deployments require both opposite-environment API and Supabase URLs/,
        )
        await assert.rejects(readFile(sandbox.cliLog), { code: 'ENOENT' })
    }
})

test('staging app deployments still require expected API and Supabase URLs', async (t) => {
    for (const variable of ['APP_EXPECTED_API_URL', 'APP_EXPECTED_SUPABASE_URL']) {
        const sandbox = await createSandbox('app')
        t.after(() => sandbox.cleanup())

        const result = await execute(sandbox, { [variable]: '' })

        assert.equal(result.code, 1)
        assert.match(
            result.stderr,
            /Expected API and Supabase Auth URLs are required for app smoke tests/,
        )
        await assert.rejects(readFile(sandbox.cliLog), { code: 'ENOENT' })
    }
})

test('a failed deployment-create request is never retried and is reported as ambiguous', async (t) => {
    const sandbox = await createSandbox('app')
    t.after(() => sandbox.cleanup())

    const result = await execute(sandbox, { MOCK_DEPLOY_FAILURE: 'true' })
    const report = await readReport(sandbox)
    const calls = (await readFile(sandbox.cliLog, 'utf8'))
        .trim()
        .split('\n')
        .map((line) => JSON.parse(line))

    assert.equal(result.code, 1)
    assert.equal(report.deploymentStatus, 'creation-outcome-unknown')
    assert.match(report.failure, /inspect Vercel for the requested commit/)
    assert.equal(calls.filter((args) => args[0] === 'deploy').length, 1)
    assert.equal(calls.filter((args) => args[0] === 'inspect').length, 0)
    assert(!JSON.stringify(report).includes(secret))
})

test('failed Vercel deployments retain the observed terminal status and commit SHA', async (t) => {
    const sandbox = await createSandbox('app')
    t.after(() => sandbox.cleanup())

    const result = await execute(sandbox, { MOCK_READY_STATE: 'ERROR' })
    const report = await readReport(sandbox)

    assert.equal(result.code, 1)
    assert.equal(report.deploymentStatus, 'ERROR')
    assert.equal(report.actualDeployedCommitSha, commitSha)
    assert.match(report.failure, /terminal status ERROR/)
    assert(!JSON.stringify(report).includes(secret))
})

test('deployment inspection fails closed when the API omits required identity or commit fields', async (t) => {
    for (const field of [
        'id',
        'ownerId',
        'projectId',
        'url',
        'readyState',
        'target',
        'aliasAssigned',
        'meta',
    ]) {
        const sandbox = await createSandbox('app')
        t.after(() => sandbox.cleanup())

        const result = await execute(sandbox, { MOCK_OMIT_FIELDS: field })
        const report = await readReport(sandbox)

        assert.equal(result.code, 1, `expected omitted ${field} to fail`)
        assert.equal(report.result, 'failed')
        assert.equal(sandbox.server.requests.length, 0)
        assert(!JSON.stringify(report).includes(secret))
    }
})

test('deployment inspection rejects authentication failures without retrying or exposing response bodies', async (t) => {
    for (const status of [401, 403]) {
        const sandbox = await createSandbox('app')
        t.after(() => sandbox.cleanup())

        const result = await execute(sandbox, {
            MOCK_API_SEQUENCE: JSON.stringify([{ status, body: { error: secret } }]),
        })
        const report = await readReport(sandbox)

        assert.equal(result.code, 1)
        assert.match(report.failure, new RegExp(`HTTP ${status}`))
        assert.equal((await readApiRequests(sandbox)).length, 1)
        assert(!JSON.stringify(report).includes(secret))
        assert(!result.stderr.includes(secret))
    }
})

test('read-only deployment inspection retries a rate limit within its bound', async (t) => {
    const sandbox = await createSandbox('app')
    t.after(() => sandbox.cleanup())

    const result = await execute(sandbox, {
        MOCK_API_SEQUENCE: JSON.stringify([{ status: 429, body: { error: 'rate limited' } }, {}]),
    })
    const report = await readReport(sandbox)

    assert.equal(result.code, 0, `${result.stderr}\n${report.failure}`)
    assert.equal((await readApiRequests(sandbox)).length, 2)
})

test('deployment inspection rejects a different project or organization', async (t) => {
    for (const [override, actualValue, reportKey, message] of [
        [
            { MOCK_INSPECT_PROJECT_ID: 'prj_other_synthetic' },
            'prj_other_synthetic',
            'actualVercelProjectId',
            /project ID does not match/,
        ],
        [
            { MOCK_INSPECT_OWNER_ID: 'team_other_synthetic' },
            'team_other_synthetic',
            'actualVercelOrganizationId',
            /organization ID does not match/,
        ],
    ]) {
        const sandbox = await createSandbox('app')
        t.after(() => sandbox.cleanup())

        const result = await execute(sandbox, override)
        const report = await readReport(sandbox)

        assert.equal(result.code, 1)
        assert.equal(report[reportKey], actualValue)
        assert.match(report.failure, message)
        assert.equal(sandbox.server.requests.length, 0)
        assert(!JSON.stringify(report).includes(secret))
    }
})

test('deployment inspection rejects an unexpected ID, URL, or commit', async (t) => {
    for (const [override, message] of [
        [{ MOCK_API_SEQUENCE: JSON.stringify([{ id: 'dpl_other' }]) }, /deployment ID/],
        [
            { MOCK_API_SEQUENCE: JSON.stringify([{ url: 'https://other.example' }]) },
            /different deployment URL/,
        ],
        [{ MOCK_COMMIT_SHA: 'b'.repeat(40) }, /commit does not match/],
        [
            { MOCK_API_SEQUENCE: JSON.stringify([{ gitSource: { sha: 'b'.repeat(40) } }]) },
            /Git commit does not match/,
        ],
    ]) {
        const sandbox = await createSandbox('app')
        t.after(() => sandbox.cleanup())

        const result = await execute(sandbox, override)
        const report = await readReport(sandbox)

        assert.equal(result.code, 1)
        assert.match(report.failure, message)
        assert.equal(sandbox.server.requests.length, 0)
    }
})

test('Vercel REST API Preview target is represented by null, not the CLI preview string', async (t) => {
    const sandbox = await createSandbox('app')
    t.after(() => sandbox.cleanup())

    const accepted = await execute(sandbox, { MOCK_TARGET: 'null' })
    const acceptedReport = await readReport(sandbox)
    assert.equal(accepted.code, 0, accepted.stderr)
    assert.equal(acceptedReport.actualVercelTarget, null)

    const rejectedSandbox = await createSandbox('app')
    t.after(() => rejectedSandbox.cleanup())
    const rejected = await execute(rejectedSandbox, { MOCK_TARGET: 'preview' })
    const report = await readReport(rejectedSandbox)
    assert.equal(rejected.code, 1)
    assert.match(report.failure, /target mismatch/)
    assert.equal(rejectedSandbox.server.requests.length, 0)
})

test('deployment domain verification requires confirmed assignment of the intended alias', async (t) => {
    const sandbox = await createSandbox('app')
    t.after(() => sandbox.cleanup())

    const result = await execute(sandbox, { MOCK_ALIASES: '["other-staging.example"]' })
    const report = await readReport(sandbox)

    assert.equal(result.code, 1)
    assert.match(report.failure, /Expected deployment domain/)
    assert.equal(sandbox.server.requests.length, 0)
})

test('deployment polling waits for Preview domain assignment before smoke tests', async (t) => {
    const sandbox = await createSandbox('app')
    t.after(() => sandbox.cleanup())

    const result = await execute(sandbox, {
        MOCK_API_SEQUENCE: JSON.stringify([{ aliasAssigned: false }, { aliasAssigned: true }]),
    })
    const report = await readReport(sandbox)

    assert.equal(result.code, 0, `${result.stderr}\n${report.failure}`)
    assert.equal((await readApiRequests(sandbox)).length, 2)
    assert.equal(report.assignedDomains[0], new URL(sandbox.environment.APP_EXPECTED_URL).hostname)
})

test('deployment inspection polls pending states until the API reports READY', async (t) => {
    const sandbox = await createSandbox('app')
    t.after(() => sandbox.cleanup())

    const result = await execute(sandbox, {
        MOCK_API_SEQUENCE: JSON.stringify([{ readyState: 'BUILDING' }, { readyState: 'READY' }]),
    })
    const report = await readReport(sandbox)

    assert.equal(result.code, 0, `${result.stderr}\n${report.failure}`)
    assert.equal(report.deploymentStatus, 'READY')
    assert.equal((await readApiRequests(sandbox)).length, 2)
})

test('production promotion verifies the production target and then re-reads the promoted deployment', async (t) => {
    const sandbox = await createSandbox('app', {
        appBundle: 'https://api.production.example https://auth.production.example',
    })
    t.after(() => sandbox.cleanup())

    const result = await execute(sandbox, {
        DEPLOYMENT_ENVIRONMENT: 'production',
        APP_EXPECTED_API_URL: 'https://api.production.example',
        APP_EXPECTED_SUPABASE_URL: 'https://auth.production.example',
        APP_FORBIDDEN_API_URL: 'https://api.staging.example',
        APP_FORBIDDEN_SUPABASE_URL: 'https://auth.staging.example',
    })
    const report = await readReport(sandbox)
    const calls = (await readFile(sandbox.cliLog, 'utf8'))
        .trim()
        .split('\n')
        .map((line) => JSON.parse(line))

    assert.equal(result.code, 0, `${result.stderr}\n${report.failure}`)
    assert.equal(report.deploymentStatus, 'READY')
    assert.equal(calls.filter((args) => args[0] === 'deploy').length, 1)
    assert.equal(calls.filter((args) => args[0] === 'promote').length, 1)
    assert.equal((await readApiRequests(sandbox)).length, 2)
})

test('deployment fails before CLI use when VERCEL_PROJECT_ID conflicts with the selected project', async (t) => {
    const sandbox = await createSandbox('app')
    t.after(() => sandbox.cleanup())

    const result = await execute(sandbox, { VERCEL_PROJECT_ID: 'prj_other_synthetic' })

    assert.equal(result.code, 1)
    assert.match(result.stderr, /VERCEL_PROJECT_ID does not match the configured app project ID/)
    await assert.rejects(readFile(sandbox.cliLog), { code: 'ENOENT' })
})

test('a deployment for the wrong Vercel target fails before domain and smoke checks', async (t) => {
    const sandbox = await createSandbox('app')
    t.after(() => sandbox.cleanup())

    const result = await execute(sandbox, { MOCK_TARGET: 'production' })
    const report = await readReport(sandbox)

    assert.equal(result.code, 1)
    assert.equal(report.actualDeployedCommitSha, commitSha)
    assert.match(report.failure, /target mismatch/)
    assert.equal(sandbox.server.requests.length, 0)
})

test('permanent smoke-test HTTP errors are not retried and do not expose bypass credentials', async (t) => {
    const sandbox = await createSandbox('app', { missingDashboard: true })
    t.after(() => sandbox.cleanup())

    const result = await execute(sandbox)
    const report = await readReport(sandbox)
    const dashboardRequests = sandbox.server.requests.filter((request) =>
        request.path.startsWith('/dashboard'),
    )

    assert.equal(result.code, 1)
    assert.match(report.failure, /HTTP 404/)
    assert.equal(dashboardRequests.length, 1)
    assert(!JSON.stringify(report).includes('synthetic-app-bypass'))
    assert(!JSON.stringify(report).includes(secret))
})

test('the executable deployment entry point validates isolated Storybook routes and headers', async (t) => {
    const sandbox = await createSandbox('storybook')
    t.after(() => sandbox.cleanup())

    const result = await execute(sandbox)
    const report = await readReport(sandbox)

    assert.equal(result.code, 0, result.stderr)
    assert.deepEqual(report.smokeTests, {
        entryAndSecurityHeaders: 'passed',
        representativeStoryAndAsset: 'passed',
    })
    assert.equal(report.targetVercelProjectId, 'prj_storybook_synthetic')
    assert.equal(report.actualVercelOrganizationId, 'team_synthetic')
    assert.equal(report.actualVercelProjectId, 'prj_storybook_synthetic')
    assert(sandbox.server.requests.some((request) => request.path.startsWith('/iframe.html?id=')))
    assert(!JSON.stringify(report).includes('synthetic-storybook-bypass'))
    assert(!JSON.stringify(report).includes(secret))
    const targets = (await readFile(sandbox.targetLog, 'utf8'))
        .trim()
        .split('\n')
        .map((line) => JSON.parse(line))
    assert(targets.every((target) => target.orgId === 'team_synthetic'))
    assert(targets.every((target) => target.projectId === 'prj_storybook_synthetic'))
})

test('smoke GETs have explicit bounded timeouts including response bodies', async () => {
    const server = http.createServer((_request, response) => {
        setTimeout(() => {
            response.writeHead(200)
            response.end('late')
        }, 100)
    })
    server.listen(0, '127.0.0.1')
    await once(server, 'listening')
    const address = server.address()
    try {
        await assert.rejects(
            deploymentHelpers.safeFetch(`http://127.0.0.1:${address.port}`, {}, 1, 10),
            /after 1 attempts/,
        )
    } finally {
        await new Promise((resolve) => server.close(resolve))
    }
})

test('deployment API request timeout covers response body consumption', async () => {
    const server = http.createServer((_request, response) => {
        response.writeHead(200, { 'content-type': 'application/json' })
        response.write('{"readyState":')
        setTimeout(() => response.end('"READY"}'), 100)
    })
    server.listen(0, '127.0.0.1')
    await once(server, 'listening')
    const address = server.address()
    try {
        await assert.rejects(
            deploymentHelpers.requestDeploymentSnapshot(
                { orgId: 'team_synthetic', vercelToken: secret },
                'dpl_synthetic',
                {
                    fetchImpl: (_url, options) =>
                        fetch(`http://127.0.0.1:${address.port}`, options),
                    attempts: 1,
                    timeoutMs: 20,
                },
            ),
            /after 1 attempts/,
        )
    } finally {
        await new Promise((resolve) => server.close(resolve))
    }
})

test('Vercel CLI requests are bounded by a process timeout', async (t) => {
    const directory = await mkdtemp(path.join(os.tmpdir(), 'vercel-cli-timeout-'))
    const cliDirectory = path.join(directory, 'bin')
    await mkdir(cliDirectory, { recursive: true })
    await writeFile(
        path.join(cliDirectory, 'vercel'),
        '#!/usr/bin/env node\nsetTimeout(() => {}, 1000)\n',
        { mode: 0o755 },
    )
    t.after(() => rm(directory, { recursive: true, force: true }))

    await assert.rejects(
        deploymentHelpers.runVercel(
            {
                sourceDirectory: directory,
                orgId: 'team_synthetic',
                projectId: 'prj_synthetic',
                vercelBinary: path.join(cliDirectory, 'vercel'),
            },
            ['inspect'],
            { operation: 'test inspection', retries: 0, timeoutMs: 20 },
        ),
        /timed out/,
    )
})

test('protected deployments fail smoke tests without the project bypass secret', async (t) => {
    const sandbox = await createSandbox('app')
    t.after(() => sandbox.cleanup())

    const result = await execute(sandbox, { VERCEL_PROTECTION_BYPASS_APP: '' })
    const report = await readReport(sandbox)

    assert.equal(result.code, 1)
    assert.match(report.failure, /HTTP 401/)
    assert(!sandbox.server.requests[0].bypass)
    assert(!JSON.stringify(report).includes(secret))
})

test('deployment modules can be imported without executing the CLI', async () => {
    const sandbox = await mkdtemp(path.join(os.tmpdir(), 'vercel-import-test-'))
    const marker = path.join(sandbox, 'executed')
    const cliDirectory = path.join(sandbox, 'bin')
    await mkdir(cliDirectory, { recursive: true })
    await writeFile(
        path.join(cliDirectory, 'vercel'),
        `#!/usr/bin/env node\nconst fs = require('node:fs')\nfs.writeFileSync(${JSON.stringify(marker)}, 'executed')\n`,
        { mode: 0o755 },
    )

    try {
        await import(`./deploy-vercel.mjs?side-effect-check=${Date.now()}`)
        await assert.rejects(readFile(marker), { code: 'ENOENT' })
    } finally {
        await rm(sandbox, { recursive: true, force: true })
    }
})
