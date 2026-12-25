import assert from 'node:assert/strict'
import test from 'node:test'

import {
    buildReleaseRange,
    compareSemVer,
    createReleasePreview,
    formatReleasePreview,
    validateReleaseRequest,
} from './release-preview.mjs'

const sourceSha = 'a'.repeat(40)
const priorSha = 'b'.repeat(40)
const rootSha = 'c'.repeat(40)
const stagingSha = 'd'.repeat(40)
const otherSha = 'e'.repeat(40)
const backendSha = 'f'.repeat(40)
const oldStagingSha = '9'.repeat(40)
const clientRepository = 'bastiegag/dwmc-client'
const backendRepository = 'bastiegag/dwmc-api'

const expectedMainChecks = [
    { workflow: 'ci.yml', id: 11, job: 'Lint, typecheck, test and build' },
    { workflow: 'e2e.yml', id: 12, job: 'Playwright tests' },
    {
        workflow: 'codeql.yml',
        id: 13,
        job: 'Analyze JavaScript/TypeScript (javascript-typescript)',
    },
]

const taggedGit = (args) => {
    if (args[0] === 'rev-list' && args[1] === '--first-parent') {
        return `${sourceSha}\n${priorSha}\n${rootSha}`
    }
    if (args[0] === 'rev-list' && args[1] === '--parents') {
        return `${sourceSha} ${priorSha} ${stagingSha}`
    }
    if (args[0] === 'for-each-ref') return `v0.1.0\0${priorSha}\0`
    if (args[0] === 'log') {
        assert.equal(args.at(-1), `${priorSha}..${sourceSha}`)
        return `${otherSha}\tAdd a synthetic feature`
    }
    throw new Error(`Unexpected synthetic Git command: ${args.join(' ')}`)
}

const firstReleaseGit = (args) => {
    if (args[0] === 'rev-list' && args[1] === '--first-parent') {
        return `${sourceSha}\n${rootSha}`
    }
    if (args[0] === 'rev-list' && args[1] === '--parents') return `${sourceSha} ${priorSha}`
    if (args[0] === 'for-each-ref') return ''
    if (args[0] === 'rev-list' && args[1] === '--max-parents=0') return rootSha
    if (args[0] === 'log') {
        assert.equal(args.at(-1), sourceSha)
        return `${rootSha}\tInitial synthetic commit\n${sourceSha}\tFirst feature`
    }
    throw new Error(`Unexpected synthetic Git command: ${args.join(' ')}`)
}

const jsonResponse = (body, status = 200) =>
    new Response(JSON.stringify(body), {
        status,
        headers: { 'Content-Type': 'application/json' },
    })

const encodedFile = (content, sha = backendSha) => ({
    type: 'file',
    encoding: 'base64',
    content: Buffer.from(content).toString('base64'),
    sha,
})

const createFetch = ({
    packageVersion = '1.0.0-beta.1',
    candidateTag = 'v1.0.0-beta.1',
    candidateTagExists = false,
    mainTip = sourceSha,
    mainTipAfter,
    failedWorkflow,
    missingWorkflow,
    ciSteps = ['Build', 'Production-preview smoke tests', 'Build Storybook'],
    stagingRun,
    stagingJobs = [
        { name: 'validate-revision', status: 'completed', conclusion: 'success' },
        { name: 'deploy-application', status: 'completed', conclusion: 'success' },
        { name: 'deploy-storybook', status: 'completed', conclusion: 'success' },
    ],
    backendRepositoryStatus = 200,
    backendRelease,
    backendReleaseNotFound = false,
    backendPackageVersion = '0.2.0',
    backendContractAvailable = true,
    backendContractSha = backendSha,
} = {}) => {
    const calls = []
    let mainBranchRequests = 0
    const fetchImpl = async (requestUrl, options = {}) => {
        calls.push({ url: String(requestUrl), options })
        assert.equal(options.method, 'GET')
        assert.equal(options.redirect, 'error')
        const url = new URL(requestUrl)
        const route = url.pathname

        if (route === `/repos/${clientRepository}/branches/main`) {
            assert.equal(options.headers.Authorization, 'Bearer synthetic-github-token')
            mainBranchRequests += 1
            return jsonResponse({
                commit: {
                    sha: mainBranchRequests > 2 && mainTipAfter ? mainTipAfter : mainTip,
                },
            })
        }
        const workflowMatch = route.match(
            new RegExp(`/repos/${clientRepository}/actions/workflows/([^/]+)/runs$`),
        )
        if (workflowMatch) {
            assert.equal(options.headers.Authorization, 'Bearer synthetic-github-token')
            const workflow = workflowMatch[1]
            if (workflow === missingWorkflow) return jsonResponse({ workflow_runs: [] })
            const check = expectedMainChecks.find(({ workflow: name }) => name === workflow)
            return jsonResponse({
                workflow_runs: check
                    ? [
                          {
                              id: check.id,
                              run_number: check.id,
                              head_sha: sourceSha,
                              head_branch: 'main',
                              event: 'push',
                              status: 'completed',
                              conclusion: workflow === failedWorkflow ? 'failure' : 'success',
                          },
                      ]
                    : [],
            })
        }
        const clientJobsMatch = route.match(
            new RegExp(`/repos/${clientRepository}/actions/runs/(\\d+)/jobs$`),
        )
        if (clientJobsMatch) {
            assert.equal(options.headers.Authorization, 'Bearer synthetic-github-token')
            const runId = Number(clientJobsMatch[1])
            const check = expectedMainChecks.find(({ id }) => id === runId)
            if (check?.workflow === 'ci.yml') {
                return jsonResponse({
                    jobs: [
                        {
                            name: check.job,
                            status: 'completed',
                            conclusion: 'success',
                            steps: ciSteps.map((name) => ({
                                name,
                                status: 'completed',
                                conclusion: 'success',
                            })),
                        },
                    ],
                })
            }
            if (check) {
                return jsonResponse({
                    jobs: [
                        {
                            name: check.job,
                            status: 'completed',
                            conclusion: check.workflow === failedWorkflow ? 'failure' : 'success',
                        },
                    ],
                })
            }
            return jsonResponse({ jobs: stagingJobs })
        }
        if (route === `/repos/${clientRepository}/contents/package.json`) {
            assert.equal(options.headers.Authorization, 'Bearer synthetic-github-token')
            return jsonResponse(encodedFile(JSON.stringify({ version: packageVersion })))
        }
        if (route === `/repos/${clientRepository}/git/ref/tags/${candidateTag}`) {
            assert.equal(options.headers.Authorization, 'Bearer synthetic-github-token')
            return candidateTagExists
                ? jsonResponse({ object: { type: 'commit', sha: sourceSha } })
                : jsonResponse({}, 404)
        }
        if (route === `/repos/${clientRepository}/git/ref/tags/v0.1.0`) {
            assert.equal(options.headers.Authorization, 'Bearer synthetic-github-token')
            return jsonResponse({ object: { type: 'commit', sha: priorSha } })
        }
        if (route === `/repos/${clientRepository}/actions/runs/444`) {
            assert.equal(options.headers.Authorization, 'Bearer synthetic-github-token')
            return jsonResponse(
                stagingRun ?? {
                    id: 444,
                    name: 'Vercel Deploy',
                    path: '.github/workflows/vercel-deploy.yml',
                    event: 'workflow_run',
                    head_branch: 'staging',
                    head_sha: stagingSha,
                    status: 'completed',
                    conclusion: 'success',
                },
            )
        }

        if (route === `/repos/${backendRepository}`) {
            assert.equal(options.headers.Authorization, undefined)
            return jsonResponse({ full_name: backendRepository }, backendRepositoryStatus)
        }
        if (route === `/repos/${backendRepository}/releases/tags/v0.2.0`) {
            assert.equal(options.headers.Authorization, undefined)
            if (backendReleaseNotFound) return jsonResponse({}, 404)
            return jsonResponse(
                backendRelease ?? {
                    tag_name: 'v0.2.0',
                    draft: false,
                    prerelease: false,
                    published_at: '2026-12-01T00:00:00Z',
                    html_url: 'https://github.com/bastiegag/dwmc-api/releases/tag/v0.2.0',
                },
            )
        }
        if (route === `/repos/${backendRepository}/git/ref/tags/v0.2.0`) {
            assert.equal(options.headers.Authorization, undefined)
            return jsonResponse({ object: { type: 'commit', sha: backendSha } })
        }
        if (
            route === `/repos/${backendRepository}/contents/package.json` &&
            url.searchParams.get('ref') === backendSha
        ) {
            assert.equal(options.headers.Authorization, undefined)
            return jsonResponse(encodedFile(JSON.stringify({ version: backendPackageVersion })))
        }
        if (route === `/repos/${backendRepository}/contents/docs/api.md`) {
            assert.equal(options.headers.Authorization, undefined)
            return backendContractAvailable
                ? jsonResponse({ type: 'file', sha: backendContractSha })
                : jsonResponse({}, 404)
        }
        throw new Error(`Unexpected synthetic GitHub GET: ${requestUrl}`)
    }
    return { fetchImpl, calls }
}

const createPreview = (options = {}) => {
    const version = options.request?.version ?? '1.0.0-beta.1'
    const { fetchImpl, calls } = createFetch({
        candidateTag: `v${version}`,
        ...options.fetch,
    })
    return {
        calls,
        promise: createReleasePreview({
            eventName: 'workflow_dispatch',
            workflowRef: 'staging',
            version: '1.0.0-beta.1',
            sourceSha,
            repository: clientRepository,
            token: 'synthetic-github-token',
            fetchImpl,
            runGitImpl: options.runGitImpl ?? taggedGit,
            ...options.request,
        }),
    }
}

test('generates a valid preview while keeping final eligibility blocked', async () => {
    const { promise, calls } = createPreview()
    const preview = await promise
    const summary = formatReleasePreview(preview)

    assert.equal(preview.previewGenerated, true)
    assert.equal(preview.releaseEligible, false)
    assert.equal(preview.finalResult, 'BLOCKED')
    assert.equal(preview.main.revision.status, 'passed')
    assert.deepEqual(
        preview.main.pushChecks.map(({ status }) => status),
        ['passed', 'passed', 'passed'],
    )
    assert.equal(preview.application.build.status, 'passed')
    assert.equal(preview.application.localSmoke.status, 'passed')
    assert.equal(preview.storybook.build.status, 'passed')
    assert.equal(preview.tagCheck.status, 'passed')
    assert.equal(preview.range.baseTag, 'v0.1.0')
    assert.equal(preview.range.headSha, sourceSha)
    assert.equal(preview.main.finalTip.status, 'passed')
    assert.equal(preview.backend.identity, 'not-provided')
    assert.equal(preview.backend.contractCompatibility, 'not-established')
    assert.equal(preview.application.production.status, 'not-performed')
    assert.equal(preview.storybook.production.status, 'not-performed')
    assert.match(summary, /Application evidence/)
    assert.match(summary, /Storybook evidence/)
    assert.match(summary, /Final result: \*\*BLOCKED\*\*/)
    assert.ok(calls.every(({ options: requestOptions }) => requestOptions.method === 'GET'))
    assert.ok(
        calls
            .filter(({ url }) => url.includes(`/repos/${backendRepository}`))
            .every(({ options: requestOptions }) => !requestOptions.headers.Authorization),
    )
})

test('builds first-release notes from the actual initial commit without a prior tag', async () => {
    const { fetchImpl } = createFetch({
        packageVersion: '0.1.0',
        candidateTag: 'v0.1.0',
    })
    const preview = await createReleasePreview({
        eventName: 'workflow_dispatch',
        workflowRef: 'staging',
        version: '0.1.0',
        sourceSha,
        repository: clientRepository,
        token: 'synthetic-github-token',
        fetchImpl,
        runGitImpl: firstReleaseGit,
    })

    assert.equal(preview.range.status, 'passed')
    assert.equal(preview.range.firstRelease, true)
    assert.equal(preview.range.baseTag, null)
    assert.equal(preview.range.baseSha, rootSha)
    assert.equal(preview.range.commits.length, 2)
})

test('applies SemVer prerelease ordering and exact version matching', async () => {
    assert.equal(compareSemVer('1.0.0-beta.1', '1.0.0-beta.2'), -1)
    assert.equal(compareSemVer('1.0.0-beta.2', '1.0.0-beta'), 1)
    assert.equal(compareSemVer('1.0.0-beta', '1.0.0'), -1)
    assert.equal(compareSemVer('1.0.0+one', '1.0.0+two'), 0)

    const { promise } = createPreview()
    const preview = await promise
    assert.equal(preview.version, '1.0.0-beta.1')
    assert.equal(preview.packageCheck.status, 'passed')
})

test('rejects invalid event, branch, version, and abbreviated commit inputs', () => {
    const base = {
        eventName: 'workflow_dispatch',
        workflowRef: 'staging',
        version: '1.0.0-beta.1',
        sourceSha,
    }
    assert.throws(() => validateReleaseRequest({ ...base, eventName: 'pull_request' }), /manual/)
    assert.throws(() => validateReleaseRequest({ ...base, workflowRef: 'main' }), /staging/)
    assert.throws(() => validateReleaseRequest({ ...base, version: 'v1.0.0' }), /SemVer/)
    assert.throws(() => validateReleaseRequest({ ...base, version: '1.0.0-01' }), /SemVer/)
    assert.throws(
        () => validateReleaseRequest({ ...base, sourceSha: 'abc123' }),
        /full 40-character/,
    )
})

test('marks a stale main SHA as failed and does not claim build evidence', async () => {
    const { promise } = createPreview({
        fetch: { mainTip: otherSha },
    })
    const preview = await promise
    assert.equal(preview.main.revision.status, 'failed')
    assert.equal(preview.application.build.status, 'not-verified')
    assert.equal(preview.storybook.build.status, 'not-verified')
    assert.equal(preview.range.status, 'not-performed')
})

test('blocks when main moves after initial revision validation', async () => {
    const { promise } = createPreview({
        fetch: { mainTipAfter: otherSha },
    })
    const preview = await promise
    assert.equal(preview.main.revision.status, 'passed')
    assert.equal(preview.main.finalTip.status, 'failed')
    assert.equal(preview.main.finalTip.observedSha, otherSha)
    assert.ok(preview.blockers.some((blocker) => blocker.includes('main branch moved')))
})

test('reports missing and failed push checks rather than accepting PR-only evidence', async () => {
    const missing = createPreview({ fetch: { missingWorkflow: 'e2e.yml' } })
    const missingPreview = await missing.promise
    assert.equal(missingPreview.main.revision.status, 'pending')
    assert.equal(missingPreview.main.pushChecks.find(({ key }) => key === 'e2e').status, 'pending')

    const failed = createPreview({ fetch: { failedWorkflow: 'codeql.yml' } })
    const failedPreview = await failed.promise
    assert.equal(failedPreview.main.revision.status, 'failed')
    assert.equal(failedPreview.main.pushChecks.find(({ key }) => key === 'codeql').status, 'failed')
})

test('rejects a conflicting tag and package-version mismatch', async () => {
    const duplicate = createPreview({ fetch: { candidateTagExists: true } })
    const duplicatePreview = await duplicate.promise
    assert.equal(duplicatePreview.tagCheck.status, 'failed')
    assert.match(duplicatePreview.tagCheck.reason, /already exists/)

    const mismatch = createPreview({ fetch: { packageVersion: '0.1.0' } })
    const mismatchPreview = await mismatch.promise
    assert.equal(mismatchPreview.packageCheck.status, 'failed')
    assert.match(mismatchPreview.packageCheck.reason, /does not match package.json/)
})

test('separates backend release identity from unverified contract compatibility', async () => {
    const { promise } = createPreview({
        request: { backendReleaseTag: 'v0.2.0' },
    })
    const preview = await promise
    assert.equal(preview.backend.repositoryAccess, 'available')
    assert.equal(preview.backend.identity, 'verified')
    assert.equal(preview.backend.sourceSha, backendSha)
    assert.equal(preview.backend.contractSource, 'available')
    assert.equal(preview.backend.contractCompatibility, 'not-established')
    assert.match(preview.backend.blockers[0], /does not establish frontend API compatibility/)
})

test('rejects inconsistent backend release identity and unavailable backend repository evidence', async () => {
    const inconsistent = createPreview({
        request: { backendReleaseTag: 'v0.2.0' },
        fetch: { backendPackageVersion: '0.2.1' },
    })
    const inconsistentPreview = await inconsistent.promise
    assert.equal(inconsistentPreview.backend.identity, 'mismatch')
    assert.match(inconsistentPreview.backend.blockers[0], /tag and backend package version differ/)

    const unavailable = createPreview({
        request: { backendReleaseTag: 'v0.2.0' },
        fetch: { backendRepositoryStatus: 404 },
    })
    const unavailablePreview = await unavailable.promise
    assert.equal(unavailablePreview.backend.repositoryAccess, 'unavailable')
    assert.equal(unavailablePreview.backend.identity, 'unverified')

    const forbidden = createPreview({
        request: { backendReleaseTag: 'v0.2.0' },
        fetch: { backendRepositoryStatus: 403 },
    })
    const forbiddenPreview = await forbidden.promise
    assert.equal(forbiddenPreview.backend.repositoryAccess, 'unavailable')
    assert.equal(forbiddenPreview.backend.identity, 'unverified')
})

test('reports a missing backend published release separately from contract compatibility', async () => {
    const { promise } = createPreview({
        request: { backendReleaseTag: 'v0.2.0' },
        fetch: { backendReleaseNotFound: true },
    })
    const preview = await promise
    assert.equal(preview.backend.repositoryAccess, 'available')
    assert.equal(preview.backend.identity, 'not-found')
    assert.equal(preview.backend.contractCompatibility, 'not-established')
    assert.match(preview.backend.reason, /No published backend GitHub Release/)
})

test('reports a missing backend API contract source without claiming compatibility', async () => {
    const { promise } = createPreview({
        request: { backendReleaseTag: 'v0.2.0' },
        fetch: { backendContractAvailable: false },
    })
    const preview = await promise
    assert.equal(preview.backend.repositoryAccess, 'available')
    assert.equal(preview.backend.contractSource, 'missing')
    assert.equal(preview.backend.contractCompatibility, 'not-established')
    assert.ok(preview.backend.blockers.some((blocker) => blocker.includes('docs/api.md')))
})

test('accepts staging deployment evidence only for the exact staging parent of the release merge', async () => {
    const verified = createPreview({
        request: { stagingDeploymentRunId: '444' },
    })
    const verifiedPreview = await verified.promise
    assert.equal(verifiedPreview.staging.status, 'passed')
    assert.equal(verifiedPreview.staging.expectedStagingSha, stagingSha)
    assert.equal(verifiedPreview.staging.sourceSha, stagingSha)
    assert.equal(verifiedPreview.staging.application.accepted, true)
    assert.equal(verifiedPreview.staging.storybook.accepted, true)

    const historical = createPreview({
        request: { stagingDeploymentRunId: '444' },
        fetch: {
            stagingRun: {
                id: 444,
                name: 'Vercel Deploy',
                path: '.github/workflows/vercel-deploy.yml',
                event: 'workflow_run',
                head_branch: 'staging',
                head_sha: oldStagingSha,
                status: 'completed',
                conclusion: 'success',
            },
        },
    })
    const historicalPreview = await historical.promise
    assert.equal(historicalPreview.staging.sourceMatches, false)
    assert.equal(historicalPreview.staging.application.accepted, false)
    assert.match(
        historicalPreview.staging.reason,
        /historical staging deployment results are not accepted/,
    )
})

test('rejects staging deployment jobs when the overall workflow run failed', async () => {
    const failed = createPreview({
        request: { stagingDeploymentRunId: '444' },
        fetch: {
            stagingRun: {
                id: 444,
                name: 'Vercel Deploy',
                path: '.github/workflows/vercel-deploy.yml',
                event: 'workflow_run',
                head_branch: 'staging',
                head_sha: stagingSha,
                status: 'completed',
                conclusion: 'failure',
            },
        },
    })
    const preview = await failed.promise
    assert.equal(preview.staging.status, 'failed')
    assert.equal(preview.staging.application.accepted, false)
    assert.match(preview.staging.reason, /completed successful run is required/)
})

test('reports partial application and Storybook staging deployments independently', async () => {
    const partial = createPreview({
        request: { stagingDeploymentRunId: '444' },
        fetch: {
            stagingJobs: [
                { name: 'validate-revision', status: 'completed', conclusion: 'success' },
                { name: 'deploy-application', status: 'completed', conclusion: 'success' },
                { name: 'deploy-storybook', status: 'completed', conclusion: 'failure' },
            ],
        },
    })
    const preview = await partial.promise
    assert.equal(preview.staging.application.status, 'passed')
    assert.equal(preview.staging.application.accepted, true)
    assert.equal(preview.staging.storybook.status, 'failed')
    assert.equal(preview.staging.storybook.accepted, false)
    assert.equal(preview.releaseEligible, false)
})

test('keeps missing staging and production evidence explicitly unperformed', async () => {
    const { promise } = createPreview()
    const preview = await promise
    assert.equal(preview.staging.application.status, 'not-performed')
    assert.equal(preview.staging.storybook.status, 'not-performed')
    assert.equal(preview.application.production.status, 'not-performed')
    assert.equal(preview.storybook.production.status, 'not-performed')
})
