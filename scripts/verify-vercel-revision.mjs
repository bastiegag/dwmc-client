import { appendFile } from 'node:fs/promises'
import path from 'node:path'
import { pathToFileURL } from 'node:url'

const workflowChecks = [
    {
        workflow: 'ci.yml',
        job: 'Lint, typecheck, test and build',
    },
    {
        workflow: 'e2e.yml',
        job: 'Playwright tests',
    },
    {
        workflow: 'codeql.yml',
        job: 'Analyze JavaScript/TypeScript (javascript-typescript)',
    },
]

const requestJson = async (url, token, fetchImpl) => {
    const response = await fetchImpl(url, {
        headers: {
            Accept: 'application/vnd.github+json',
            Authorization: `Bearer ${token}`,
            'X-GitHub-Api-Version': '2022-11-28',
        },
        signal: AbortSignal.timeout(10_000),
    })

    if (!response.ok) {
        throw new Error(`GitHub API request failed with HTTP ${response.status}`)
    }

    return response.json()
}

const getWorkflowRun = async ({ apiBaseUrl, branch, fetchImpl, repo, sha, token, workflow }) => {
    const endpoint = new URL(`/repos/${repo}/actions/workflows/${workflow}/runs`, apiBaseUrl)
    endpoint.search = new URLSearchParams({
        branch,
        event: 'push',
        head_sha: sha,
        per_page: '100',
    }).toString()

    const result = await requestJson(endpoint, token, fetchImpl)
    const matchingRuns = (result.workflow_runs ?? []).filter(
        (run) => run.head_sha === sha && run.head_branch === branch && run.event === 'push',
    )

    return matchingRuns.sort((left, right) => right.run_number - left.run_number)[0]
}

const getJobs = async ({ apiBaseUrl, fetchImpl, repo, run, token }) => {
    const endpoint = new URL(`/repos/${repo}/actions/runs/${run.id}/jobs`, apiBaseUrl)
    endpoint.searchParams.set('per_page', '100')

    const result = await requestJson(endpoint, token, fetchImpl)
    return result.jobs ?? []
}

const findLatestRun = async ({ apiBaseUrl, branch, fetchImpl, repo, sha, token, workflow }) => {
    const endpoint = new URL(`/repos/${repo}/actions/workflows/${workflow}/runs`, apiBaseUrl)
    endpoint.search = new URLSearchParams({
        branch,
        event: 'push',
        head_sha: sha,
        per_page: '100',
    }).toString()

    const result = await requestJson(endpoint, token, fetchImpl)
    const runs = (result.workflow_runs ?? [])
        .filter((run) => run.head_sha === sha && run.head_branch === branch && run.event === 'push')
        .sort((left, right) => right.run_number - left.run_number)

    return runs[0]
}

export const validateRevision = async ({
    apiBaseUrl = 'https://api.github.com',
    branch,
    expectedBranch,
    fetchImpl = fetch,
    repo,
    runId,
    sha,
    pollIntervalMs = 15_000,
    timeoutMs = 10 * 60_000,
    token,
}) => {
    if (!/^[a-f0-9]{40}$/i.test(sha ?? '')) {
        throw new Error('The selected revision must be a full 40-character commit SHA.')
    }
    if (!['main', 'staging'].includes(branch) || branch !== expectedBranch) {
        throw new Error('The deployment branch is not authorized for this environment.')
    }
    if (!/^[^/]+\/[^/]+$/.test(repo ?? '') || !token) {
        throw new Error('GitHub repository or read-only API credentials are not configured.')
    }

    const apiUrl = new URL(apiBaseUrl)
    if (apiUrl.protocol !== 'https:' && !['localhost', '127.0.0.1'].includes(apiUrl.hostname)) {
        throw new Error('The GitHub API endpoint must use HTTPS.')
    }

    const checkBranchTip = async () => {
        const branchResult = await requestJson(
            new URL(`/repos/${repo}/branches/${encodeURIComponent(branch)}`, apiBaseUrl),
            token,
            fetchImpl,
        )
        if (branchResult.commit?.sha !== sha) {
            throw new Error('The selected revision is stale; it is no longer the branch tip.')
        }
    }
    const checkStartedAt = Date.now()
    await checkBranchTip()

    while (true) {
        try {
            const runs = await Promise.all(
                workflowChecks.map(async ({ workflow, job }) => {
                    const run =
                        runId && workflow === 'ci.yml'
                            ? await getWorkflowRun({
                                  apiBaseUrl,
                                  branch,
                                  fetchImpl,
                                  repo,
                                  sha,
                                  token,
                                  workflow,
                              })
                            : await findLatestRun({
                                  apiBaseUrl,
                                  branch,
                                  fetchImpl,
                                  repo,
                                  sha,
                                  token,
                                  workflow,
                              })

                    if (!run || (runId && workflow === 'ci.yml' && run.id !== Number(runId))) {
                        throw Object.assign(
                            new Error(`Waiting for the required push workflow: ${workflow}.`),
                            { pending: true },
                        )
                    }
                    if (run.status !== 'completed') {
                        throw Object.assign(
                            new Error(`Waiting for the required push workflow: ${workflow}.`),
                            { pending: true },
                        )
                    }
                    if (run.conclusion !== 'success') {
                        throw new Error(`The push workflow failed: ${workflow}.`)
                    }

                    const jobs = await getJobs({ apiBaseUrl, fetchImpl, repo, run, token })
                    const matchingJob = jobs.find((candidate) => candidate.name === job)
                    if (!matchingJob || matchingJob.status !== 'completed') {
                        throw Object.assign(
                            new Error(`Waiting for the required push check: ${job}.`),
                            { pending: true },
                        )
                    }
                    if (matchingJob.conclusion !== 'success') {
                        throw new Error(`Required push check failed: ${job}.`)
                    }
                    return run
                }),
            )

            await checkBranchTip()
            return { branch, runIds: runs.map(({ id }) => id), sha }
        } catch (error) {
            if (!error.pending) throw error
            if (Date.now() - checkStartedAt >= timeoutMs) {
                throw new Error(`Timed out waiting for required push checks: ${error.message}`)
            }
            await new Promise((resolve) => setTimeout(resolve, pollIntervalMs))
        }
    }
}

const runCli = async () => {
    const eventName = process.env.GITHUB_EVENT_NAME
    const branch =
        eventName === 'workflow_run' ? process.env.WORKFLOW_RUN_BRANCH : process.env.GITHUB_REF_NAME
    const sha =
        eventName === 'workflow_run'
            ? process.env.WORKFLOW_RUN_SHA
            : process.env.DEPLOYMENT_COMMIT_SHA
    const expectedBranch = process.env.DEPLOYMENT_ENVIRONMENT === 'production' ? 'main' : 'staging'

    if (!['workflow_run', 'workflow_dispatch'].includes(eventName)) {
        throw new Error('Only push-completion and manual deployment requests are supported.')
    }
    if (eventName === 'workflow_run' && process.env.WORKFLOW_RUN_CONCLUSION !== 'success') {
        throw new Error('The triggering CI workflow did not succeed.')
    }

    const result = await validateRevision({
        branch,
        expectedBranch,
        repo: process.env.GITHUB_REPOSITORY,
        runId: eventName === 'workflow_run' ? process.env.WORKFLOW_RUN_ID : undefined,
        sha,
        token: process.env.GITHUB_TOKEN,
    })

    if (process.env.GITHUB_OUTPUT) {
        await appendFile(
            process.env.GITHUB_OUTPUT,
            `commit_sha=${result.sha}\nbranch=${result.branch}\n`,
        )
    }
    console.log(`Validated ${result.branch} revision ${result.sha}.`)
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
    runCli().catch((error) => {
        console.error(error.message)
        process.exitCode = 1
    })
}
