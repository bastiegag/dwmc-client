import assert from 'node:assert/strict'
import test from 'node:test'

import { validateRevision } from './verify-vercel-revision.mjs'

const sha = 'b'.repeat(40)
const repo = 'bastiegag/dwmc-client'
const runsByWorkflow = {
    'ci.yml': { id: 101, job: 'Lint, typecheck, test and build' },
    'e2e.yml': { id: 102, job: 'Playwright tests' },
    'codeql.yml': {
        id: 103,
        job: 'Analyze JavaScript/TypeScript (javascript-typescript)',
    },
}

const createFetch =
    ({ failedWorkflow, pendingWorkflow, tip = sha } = {}) =>
    async (requestUrl) => {
        const url = new URL(requestUrl)
        if (url.pathname.endsWith('/branches/staging')) {
            return Response.json({ commit: { sha: tip } })
        }
        const workflowMatch = url.pathname.match(/workflows\/([^/]+)\/runs$/)
        if (workflowMatch) {
            const workflow = workflowMatch[1]
            const run = runsByWorkflow[workflow]
            return Response.json({
                workflow_runs: run
                    ? [
                          {
                              id: run.id,
                              run_number: run.id,
                              head_sha: sha,
                              head_branch: 'staging',
                              event: 'push',
                              status: workflow === pendingWorkflow ? 'in_progress' : 'completed',
                              conclusion:
                                  workflow === failedWorkflow
                                      ? 'failure'
                                      : workflow === pendingWorkflow
                                        ? null
                                        : 'success',
                          },
                      ]
                    : [],
            })
        }
        const jobsMatch = url.pathname.match(/actions\/runs\/(\d+)\/jobs$/)
        if (jobsMatch) {
            const run = Object.values(runsByWorkflow).find(({ id }) => id === Number(jobsMatch[1]))
            return Response.json({
                jobs: run
                    ? [
                          {
                              name: run.job,
                              status: 'completed',
                              conclusion:
                                  run.job === runsByWorkflow[failedWorkflow]?.job
                                      ? 'failure'
                                      : 'success',
                          },
                      ]
                    : [],
            })
        }
        return Response.json({ message: 'Not found' }, { status: 404 })
    }

test('only the current branch-tip commit with successful push workflows is deployable', async () => {
    const result = await validateRevision({
        branch: 'staging',
        expectedBranch: 'staging',
        repo,
        sha,
        token: 'synthetic-github-token',
        fetchImpl: createFetch(),
    })
    assert.deepEqual(result, {
        branch: 'staging',
        runIds: [101, 102, 103],
        sha,
    })
})

test('a stale revision is rejected before workflow run lookups', async () => {
    let requestCount = 0
    await assert.rejects(
        validateRevision({
            branch: 'staging',
            expectedBranch: 'staging',
            repo,
            sha,
            token: 'synthetic-github-token',
            fetchImpl: async (...args) => {
                requestCount += 1
                return createFetch({ tip: 'c'.repeat(40) })(...args)
            },
        }),
        /revision is stale/,
    )
    assert.equal(requestCount, 1)
})

test('a failed required push workflow blocks deployment', async () => {
    await assert.rejects(
        validateRevision({
            branch: 'staging',
            expectedBranch: 'staging',
            repo,
            sha,
            token: 'synthetic-github-token',
            fetchImpl: createFetch({ failedWorkflow: 'e2e.yml' }),
        }),
        /push workflow failed|Required push check did not pass/,
    )
})

test('the deployment gate waits for required push checks that are still running', async () => {
    let e2eRuns = 0
    const fetchImpl = async (requestUrl, options) => {
        if (new URL(requestUrl).pathname.endsWith('/workflows/e2e.yml/runs')) {
            e2eRuns += 1
            return createFetch({
                pendingWorkflow: e2eRuns === 1 ? 'e2e.yml' : undefined,
            })(requestUrl, options)
        }
        return createFetch()(requestUrl, options)
    }

    const result = await validateRevision({
        branch: 'staging',
        expectedBranch: 'staging',
        repo,
        sha,
        token: 'synthetic-github-token',
        pollIntervalMs: 0,
        fetchImpl,
    })
    assert.equal(result.sha, sha)
    assert.equal(e2eRuns, 2)
})

test('a branch that advances while checks are being collected is rejected', async () => {
    let branchReads = 0
    await assert.rejects(
        validateRevision({
            branch: 'staging',
            expectedBranch: 'staging',
            repo,
            sha,
            token: 'synthetic-github-token',
            fetchImpl: async (requestUrl, options) => {
                if (new URL(requestUrl).pathname.endsWith('/branches/staging')) {
                    branchReads += 1
                    return Response.json({
                        commit: { sha: branchReads === 1 ? sha : 'c'.repeat(40) },
                    })
                }
                return createFetch()(requestUrl, options)
            },
        }),
        /revision is stale/,
    )
    assert.equal(branchReads, 2)
})

test('the required-check wait has a fixed timeout', async () => {
    await assert.rejects(
        validateRevision({
            branch: 'staging',
            expectedBranch: 'staging',
            repo,
            sha,
            token: 'synthetic-github-token',
            pollIntervalMs: 0,
            timeoutMs: 0,
            fetchImpl: createFetch({ pendingWorkflow: 'e2e.yml' }),
        }),
        /Timed out waiting/,
    )
})

test('a production request cannot use staging and a staging request cannot use main', async () => {
    await assert.rejects(
        validateRevision({
            branch: 'staging',
            expectedBranch: 'main',
            repo,
            sha,
            token: 'synthetic-github-token',
            fetchImpl: createFetch(),
        }),
        /not authorized/,
    )
})

test('missing SHA, repository, or GitHub token fails closed', async () => {
    await assert.rejects(
        validateRevision({
            branch: 'staging',
            expectedBranch: 'staging',
            repo,
            sha: 'not-a-full-sha',
            token: 'synthetic-github-token',
            fetchImpl: createFetch(),
        }),
        /full 40-character/,
    )
    await assert.rejects(
        validateRevision({
            branch: 'staging',
            expectedBranch: 'staging',
            repo,
            sha,
            token: '',
            fetchImpl: createFetch(),
        }),
        /credentials are not configured/,
    )
})
