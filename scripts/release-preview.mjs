#!/usr/bin/env node

import { execFileSync } from 'node:child_process'
import { appendFileSync } from 'node:fs'
import path from 'node:path'
import { pathToFileURL } from 'node:url'

import { validateRevision } from './verify-vercel-revision.mjs'

const GITHUB_API = 'https://api.github.com'
const CLIENT_REPOSITORY = 'bastiegag/dwmc-client'
const BACKEND_REPOSITORY = 'bastiegag/dwmc-api'
const REQUEST_TIMEOUT_MS = 10_000
const SOURCE_SHA_PATTERN = /^[0-9a-f]{40}$/i
const SEMVER_PATTERN =
    /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(?:-([0-9A-Za-z-]+(?:\.[0-9A-Za-z-]+)*))?(?:\+([0-9A-Za-z-]+(?:\.[0-9A-Za-z-]+)*))?$/
const REQUIRED_PUSH_CHECKS = [
    {
        key: 'ci',
        workflow: 'ci.yml',
        name: 'CI quality, application build/smoke, and Storybook build',
    },
    { key: 'e2e', workflow: 'e2e.yml', name: 'Playwright tests' },
    {
        key: 'codeql',
        workflow: 'codeql.yml',
        name: 'Analyze JavaScript/TypeScript (javascript-typescript)',
    },
]
const REQUIRED_CI_STEPS = [
    { key: 'applicationBuild', name: 'Build' },
    { key: 'applicationSmoke', name: 'Production-preview smoke tests' },
    { key: 'storybookBuild', name: 'Build Storybook' },
]
const REQUIRED_VERCEL_JOBS = [
    { key: 'revisionValidation', name: 'validate-revision' },
    { key: 'application', name: 'deploy-application' },
    { key: 'storybook', name: 'deploy-storybook' },
]

class GitHubApiError extends Error {
    constructor(status, context) {
        super(
            status === 'network'
                ? `${context} could not be reached.`
                : `${context} request failed with HTTP ${status}.`,
        )
        this.status = status
    }
}

const parseSemVer = (version) => {
    if (typeof version !== 'string') return null
    const match = SEMVER_PATTERN.exec(version)
    if (!match) return null
    const prerelease = match[4]?.split('.') ?? []
    if (
        prerelease.some(
            (identifier) =>
                /^\d+$/.test(identifier) &&
                identifier.length > 1 &&
                identifier.startsWith('0'),
        )
    ) {
        return null
    }
    return {
        major: match[1],
        minor: match[2],
        patch: match[3],
        prerelease,
    }
}

export const compareSemVer = (left, right) => {
    const a = parseSemVer(left)
    const b = parseSemVer(right)
    if (!a || !b) throw new Error('Cannot compare an invalid SemVer version.')

    for (const part of ['major', 'minor', 'patch']) {
        if (a[part] !== b[part]) {
            if (a[part].length !== b[part].length) {
                return a[part].length < b[part].length ? -1 : 1
            }
            return a[part] < b[part] ? -1 : 1
        }
    }
    if (a.prerelease.length === 0 && b.prerelease.length > 0) return 1
    if (a.prerelease.length > 0 && b.prerelease.length === 0) return -1
    for (let index = 0; index < Math.max(a.prerelease.length, b.prerelease.length); index += 1) {
        const leftIdentifier = a.prerelease[index]
        const rightIdentifier = b.prerelease[index]
        if (leftIdentifier === undefined) return -1
        if (rightIdentifier === undefined) return 1
        if (leftIdentifier === rightIdentifier) continue
        const leftNumeric = /^\d+$/.test(leftIdentifier)
        const rightNumeric = /^\d+$/.test(rightIdentifier)
        if (leftNumeric && rightNumeric) {
            if (leftIdentifier.length !== rightIdentifier.length) {
                return leftIdentifier.length < rightIdentifier.length ? -1 : 1
            }
            return leftIdentifier < rightIdentifier ? -1 : 1
        }
        if (leftNumeric !== rightNumeric) return leftNumeric ? -1 : 1
        return leftIdentifier < rightIdentifier ? -1 : 1
    }
    return 0
}

export const validateReleaseRequest = ({
    eventName,
    workflowRef,
    version,
    sourceSha,
    backendReleaseTag,
    stagingDeploymentRunId,
}) => {
    if (eventName !== 'workflow_dispatch') {
        throw new Error('Release preview is permitted only for a manual workflow dispatch.')
    }
    if (workflowRef !== 'staging') {
        throw new Error('Trusted release preview tooling must run from the staging branch.')
    }
    if (!parseSemVer(version)) {
        throw new Error('VERSION must be an exact SemVer version without a v prefix.')
    }
    if (!SOURCE_SHA_PATTERN.test(sourceSha ?? '')) {
        throw new Error('SOURCE_SHA must be a full 40-character commit SHA.')
    }
    if (backendReleaseTag && !/^v.+$/.test(backendReleaseTag)) {
        throw new Error('BACKEND_RELEASE_TAG must be a v-prefixed SemVer release tag.')
    }
    if (backendReleaseTag && !parseSemVer(backendReleaseTag.slice(1))) {
        throw new Error('BACKEND_RELEASE_TAG must be a v-prefixed SemVer release tag.')
    }
    if (stagingDeploymentRunId && !/^[1-9]\d*$/.test(stagingDeploymentRunId)) {
        throw new Error('STAGING_DEPLOYMENT_RUN_ID must be a positive workflow run ID.')
    }
    return {
        version,
        sourceSha: sourceSha.toLowerCase(),
        backendReleaseTag: backendReleaseTag || null,
        stagingDeploymentRunId: stagingDeploymentRunId || null,
    }
}

const makeReader = ({ repository, token, fetchImpl, context }) => {
    const baseHeaders = {
        Accept: 'application/vnd.github+json',
        'X-GitHub-Api-Version': '2022-11-28',
    }
    if (token) baseHeaders.Authorization = `Bearer ${token}`

    const safeFetch = async (url, options = {}) => {
        try {
            return await fetchImpl(url, {
                ...options,
                method: 'GET',
                redirect: 'error',
                headers: { ...baseHeaders, ...options.headers },
                signal: options.signal ?? AbortSignal.timeout(REQUEST_TIMEOUT_MS),
            })
        } catch {
            throw new GitHubApiError('network', context)
        }
    }
    const pathFor = (route) => `${GITHUB_API}/repos/${repository}${route}`

    return {
        safeFetch,
        async getJson(route, { allowNotFound = false } = {}) {
            const response = await safeFetch(pathFor(route))
            if (allowNotFound && response.status === 404) return null
            if (!response.ok) throw new GitHubApiError(response.status, context)
            try {
                return await response.json()
            } catch {
                throw new Error(`${context} returned an invalid JSON response.`)
            }
        },
    }
}

const runGit = (args) => {
    try {
        return execFileSync('git', args, {
            encoding: 'utf8',
            stdio: ['ignore', 'pipe', 'ignore'],
            maxBuffer: 8 * 1024 * 1024,
        }).trimEnd()
    } catch (error) {
        const gitError = new Error('The selected Git revision or range could not be verified.')
        gitError.status = error?.status
        throw gitError
    }
}

const parseTagRefs = (output) =>
    output
        .split(/\r?\n/)
        .filter(Boolean)
        .map((line) => {
            const [name, objectSha, peeledSha] = line.split('\0')
            const version = name?.startsWith('v') ? name.slice(1) : ''
            if (!parseSemVer(version)) return null
            const commitSha = peeledSha || objectSha
            if (!SOURCE_SHA_PATTERN.test(commitSha ?? '')) return null
            return { name, version, commitSha: commitSha.toLowerCase() }
        })
        .filter(Boolean)

const parseCommitLog = (output) =>
    output
        .split(/\r?\n/)
        .filter(Boolean)
        .map((line) => {
            const separator = line.indexOf('\t')
            if (separator < 0) throw new Error('The verified release range is malformed.')
            return { sha: line.slice(0, separator), subject: line.slice(separator + 1) }
        })

export const buildReleaseRange = ({ sourceSha, version, runGitImpl = runGit }) => {
    const normalizedSha = sourceSha.toLowerCase()
    const firstParent = runGitImpl(['rev-list', '--first-parent', normalizedSha])
        .split(/\r?\n/)
        .filter(Boolean)
        .map((sha) => sha.toLowerCase())
    if (firstParent[0] !== normalizedSha) {
        throw new Error('The selected source commit is not available in the checked-out history.')
    }

    const tags = parseTagRefs(
        runGitImpl([
            'for-each-ref',
            '--format=%(refname:short)%00%(objectname)%00%(*objectname)',
            'refs/tags/v*',
        ]),
    )
    const tagsByCommit = new Map()
    for (const tag of tags) {
        const atCommit = tagsByCommit.get(tag.commitSha) ?? []
        atCommit.push(tag)
        tagsByCommit.set(tag.commitSha, atCommit)
    }

    let previousTag
    for (const commitSha of firstParent) {
        const tagsAtCommit = tagsByCommit.get(commitSha)
        if (!tagsAtCommit?.length) continue
        tagsAtCommit.sort((left, right) => compareSemVer(right.version, left.version))
        previousTag = tagsAtCommit[0]
        break
    }
    if (previousTag && compareSemVer(version, previousTag.version) <= 0) {
        throw new Error(`VERSION must be greater than the prior release tag ${previousTag.name}.`)
    }

    if (previousTag) {
        return {
            baseTag: previousTag.name,
            baseSha: previousTag.commitSha,
            headSha: normalizedSha,
            firstRelease: false,
            commits: parseCommitLog(
                runGitImpl([
                    'log',
                    '--no-merges',
                    '--reverse',
                    '--format=%H%x09%s',
                    `${previousTag.commitSha}..${normalizedSha}`,
                ]),
            ),
        }
    }

    const roots = runGitImpl(['rev-list', '--max-parents=0', normalizedSha])
        .split(/\r?\n/)
        .filter(Boolean)
        .map((sha) => sha.toLowerCase())
    if (roots.length !== 1 || !firstParent.includes(roots[0])) {
        throw new Error('The first-release range has no single verifiable initial commit.')
    }
    return {
        baseTag: null,
        baseSha: roots[0],
        headSha: normalizedSha,
        firstRelease: true,
        commits: parseCommitLog(
            runGitImpl(['log', '--no-merges', '--reverse', '--format=%H%x09%s', normalizedSha]),
        ),
    }
}

const getReleaseMergeParent = (sourceSha, runGitImpl) => {
    const parts = runGitImpl(['rev-list', '--parents', '-n', '1', sourceSha])
        .split(/\s+/)
        .filter(Boolean)
        .map((sha) => sha.toLowerCase())
    if (parts[0] !== sourceSha.toLowerCase()) {
        throw new Error('The selected main commit is not available in the verified Git history.')
    }
    if (parts.length < 3) return null
    return parts[2]
}

const stepStatus = (steps, name) => {
    const step = steps?.find((candidate) => candidate.name === name)
    if (!step) return { status: 'missing', reason: `Required CI step was not found: ${name}.` }
    if (step.conclusion === 'success') return { status: 'passed', name }
    if (step.conclusion && step.conclusion !== 'success') {
        return { status: 'failed', name, reason: `CI step did not succeed: ${name}.` }
    }
    return { status: 'pending', name, reason: `CI step has not completed: ${name}.` }
}

const jobStatus = (jobs, name) => {
    const job = jobs?.find((candidate) => candidate.name === name)
    if (!job) return { status: 'missing', reason: `Required workflow job was not found: ${name}.` }
    if (job.conclusion === 'success') return { status: 'passed', name }
    if (job.status !== 'completed') return { status: 'pending', name }
    return {
        status: job.conclusion === 'skipped' ? 'not-performed' : 'failed',
        name,
        reason: `Workflow job ${name} concluded ${job.conclusion ?? 'without a result'}.`,
    }
}

const classifyRevisionFailure = (error) => {
    const message = error?.message ?? 'Required push checks could not be verified.'
    const failure = { status: 'not-verified', reason: message }
    if (/timed out waiting|waiting for the required/i.test(message)) failure.status = 'pending'
    else if (/stale|failed|not authorized/i.test(message)) failure.status = 'failed'
    return failure
}

const initialPushChecks = () =>
    REQUIRED_PUSH_CHECKS.map((check) => ({
        ...check,
        status: 'not-performed',
        runId: null,
    }))

const markKnownRevisionFailure = (checks, error) => {
    const message = error?.message ?? ''
    const failedWorkflow = /(?:failed: |workflow: )(ci\.yml|e2e\.yml|codeql\.yml)/i.exec(
        message,
    )?.[1]
    const failedJob =
        /(?:failed: |check: )(Lint, typecheck, test and build|Playwright tests|Analyze JavaScript\/TypeScript \(javascript-typescript\))/i.exec(
            message,
        )?.[1]
    const check = checks.find(
        (candidate) =>
            candidate.workflow.toLowerCase() === failedWorkflow?.toLowerCase() ||
            candidate.name === failedJob,
    )
    if (!check) return
    check.status = /timed out waiting|waiting for the required/i.test(message)
        ? 'pending'
        : 'failed'
    check.reason = message
}

const readApplicationBuildEvidence = async (reader, ciRunId) => {
    try {
        const jobsResponse = await reader.getJson(`/actions/runs/${ciRunId}/jobs?per_page=100`)
        const ciJob = jobsResponse.jobs?.find(
            (job) => job.name === 'Lint, typecheck, test and build',
        )
        if (!ciJob || ciJob.conclusion !== 'success') {
            throw new Error('The required CI quality job is not successful.')
        }
        const steps = ciJob.steps ?? []
        return Object.fromEntries(
            REQUIRED_CI_STEPS.map(({ key, name }) => [key, stepStatus(steps, name)]),
        )
    } catch (error) {
        const notVerified = {
            status: 'not-verified',
            reason: error.message,
        }
        return Object.fromEntries(REQUIRED_CI_STEPS.map(({ key }) => [key, notVerified]))
    }
}

const resolveRemoteTagCommit = async (reader, tagName) => {
    let ref = await reader.getJson(`/git/ref/tags/${encodeURIComponent(tagName)}`, {
        allowNotFound: true,
    })
    if (!ref) return null
    let object = ref.object
    for (let depth = 0; depth < 8; depth += 1) {
        if (object?.type === 'commit' && SOURCE_SHA_PATTERN.test(object.sha ?? '')) {
            return object.sha.toLowerCase()
        }
        if (object?.type !== 'tag' || !SOURCE_SHA_PATTERN.test(object.sha ?? '')) {
            throw new Error('The previous release tag does not resolve to a commit.')
        }
        const annotatedTag = await reader.getJson(`/git/tags/${object.sha}`)
        object = annotatedTag.object
    }
    throw new Error('The previous release tag has too many nested tag objects.')
}

const readFileAtRevision = async (reader, filePath, revision) => {
    const file = await reader.getJson(`/contents/${filePath}?ref=${encodeURIComponent(revision)}`)
    if (file.type !== 'file' || file.encoding !== 'base64' || typeof file.content !== 'string') {
        throw new Error(`${filePath} at the selected revision could not be verified.`)
    }
    let content
    try {
        content = Buffer.from(file.content, 'base64').toString('utf8')
    } catch {
        throw new Error(`${filePath} at the selected revision is not valid base64.`)
    }
    return { file, content }
}

const inspectStagingDeployment = async ({ runId, reader, mainSourceSha, runGitImpl }) => {
    const noRun = {
        status: 'not-provided',
        reason: 'No staging Vercel deployment workflow run was selected.',
        sourceSha: null,
        expectedStagingSha: null,
        revisionValidation: { status: 'not-performed' },
        application: { status: 'not-performed', accepted: false },
        storybook: { status: 'not-performed', accepted: false },
    }
    if (!runId) return noRun

    let expectedStagingSha
    try {
        expectedStagingSha = getReleaseMergeParent(mainSourceSha, runGitImpl)
    } catch (error) {
        return {
            ...noRun,
            status: 'not-verified',
            reason: error.message,
        }
    }
    if (!expectedStagingSha) {
        return {
            ...noRun,
            status: 'not-verified',
            reason: 'The selected main revision has no staging release-PR merge parent to match.',
        }
    }

    try {
        const run = await reader.getJson(`/actions/runs/${runId}`, { allowNotFound: true })
        if (!run) {
            return {
                ...noRun,
                status: 'not-found',
                expectedStagingSha,
                reason: 'The selected Vercel workflow run was not found.',
            }
        }
        if (
            run.id !== Number(runId) ||
            run.name !== 'Vercel Deploy' ||
            run.path !== '.github/workflows/vercel-deploy.yml' ||
            run.event !== 'workflow_run' ||
            run.head_branch !== 'staging' ||
            !SOURCE_SHA_PATTERN.test(run.head_sha ?? '')
        ) {
            return {
                ...noRun,
                status: 'rejected',
                expectedStagingSha,
                sourceSha: run.head_sha ?? null,
                reason: 'The selected run is not an automatic staging Vercel deployment for a full source SHA.',
            }
        }
        if (run.status !== 'completed' || run.conclusion !== 'success') {
            return {
                ...noRun,
                status: run.status === 'completed' ? 'failed' : 'pending',
                expectedStagingSha,
                sourceSha: run.head_sha.toLowerCase(),
                reason: `The selected Vercel workflow run is ${run.status === 'completed' ? `completed with conclusion ${run.conclusion ?? 'missing'}` : run.status}; a completed successful run is required.`,
            }
        }

        const jobsResponse = await reader.getJson(`/actions/runs/${run.id}/jobs?per_page=100`)
        const jobs = jobsResponse.jobs ?? []
        const revisionValidation = jobStatus(jobs, 'validate-revision')
        const application = jobStatus(jobs, 'deploy-application')
        const storybook = jobStatus(jobs, 'deploy-storybook')
        const sourceSha = run.head_sha.toLowerCase()
        const sourceMatches = sourceSha === expectedStagingSha
        const acceptedBase = sourceMatches && revisionValidation.status === 'passed'
        const acceptedApplication = acceptedBase && application.status === 'passed'
        const acceptedStorybook = acceptedBase && storybook.status === 'passed'
        const reasons = []
        if (!sourceMatches) {
            reasons.push(
                `The deployment SHA ${sourceSha} is not the release PR staging parent ${expectedStagingSha}; historical staging deployment results are not accepted.`,
            )
        }
        if (revisionValidation.status !== 'passed') {
            reasons.push('The Vercel run did not pass its revision-validation job.')
        }
        if (!acceptedApplication)
            reasons.push('Application staging deployment evidence is not accepted.')
        if (!acceptedStorybook)
            reasons.push('Storybook staging deployment evidence is not accepted.')

        return {
            status: acceptedApplication && acceptedStorybook ? 'passed' : 'partial-or-blocked',
            runId: run.id,
            url: `https://github.com/${CLIENT_REPOSITORY}/actions/runs/${run.id}`,
            sourceSha,
            expectedStagingSha,
            sourceMatches,
            revisionValidation,
            application: { ...application, accepted: acceptedApplication },
            storybook: { ...storybook, accepted: acceptedStorybook },
            reason: reasons.join(' '),
        }
    } catch (error) {
        return {
            ...noRun,
            status: 'not-verified',
            expectedStagingSha,
            reason: error.message,
        }
    }
}

const inspectBackendRelease = async ({ tag, fetchImpl }) => {
    const noRelease = {
        repository: BACKEND_REPOSITORY,
        repositoryAccess: 'not-inspected',
        reference: tag,
        identity: 'not-provided',
        version: null,
        sourceSha: null,
        releaseUrl: null,
        contractSource: 'not-inspected',
        contractCompatibility: 'not-established',
        reason: 'No backend release tag was supplied; backend release identity was not inspected.',
        blockers: [
            'No backend release reference was supplied, so the backend release identity is not verified.',
            'Release-specific backend API contract compatibility evidence is missing.',
        ],
    }
    if (!tag) return noRelease

    const reader = makeReader({
        repository: BACKEND_REPOSITORY,
        fetchImpl,
        context: 'Backend repository',
    })
    let repositoryAccessible = false
    try {
        const repository = await reader.getJson('')
        if (repository.full_name?.toLowerCase() !== BACKEND_REPOSITORY) {
            return {
                ...noRelease,
                reference: tag,
                repositoryAccess: 'unavailable',
                identity: 'unverified',
                reason: 'The backend repository identity did not match the expected repository.',
                blockers: [
                    'The backend repository could not be authoritatively identified.',
                    'Release-specific backend API contract compatibility evidence is missing.',
                ],
            }
        }
        repositoryAccessible = true

        const release = await reader.getJson(`/releases/tags/${encodeURIComponent(tag)}`, {
            allowNotFound: true,
        })
        if (!release) {
            return {
                ...noRelease,
                reference: tag,
                repositoryAccess: 'available',
                identity: 'not-found',
                contractSource: 'not-available-without-release',
                reason: `No published backend GitHub Release was found for ${tag}.`,
                blockers: [
                    `No published backend GitHub Release was found for ${tag}; a backend preview or CI run is not a release.`,
                    'Release-specific backend API contract compatibility evidence is missing.',
                ],
            }
        }
        if (release.tag_name !== tag || release.draft || !release.published_at) {
            return {
                ...noRelease,
                reference: tag,
                repositoryAccess: 'available',
                identity: 'invalid',
                reason: 'The backend release is draft, unpublished, or does not match the requested tag.',
                blockers: [
                    'The selected backend reference is not a published GitHub Release matching the requested tag.',
                    'Release-specific backend API contract compatibility evidence is missing.',
                ],
            }
        }

        const tagCommitSha = await resolveRemoteTagCommit(reader, tag)
        if (!tagCommitSha) {
            return {
                ...noRelease,
                reference: tag,
                repositoryAccess: 'available',
                identity: 'invalid',
                reason: 'The published backend release tag does not resolve to a commit.',
                blockers: [
                    'The selected backend release tag could not be resolved to an exact commit.',
                    'Release-specific backend API contract compatibility evidence is missing.',
                ],
            }
        }
        const [{ content: packageContent }, contractFile] = await Promise.all([
            readFileAtRevision(reader, 'package.json', tagCommitSha),
            reader.getJson(`/contents/docs/api.md?ref=${encodeURIComponent(tagCommitSha)}`, {
                allowNotFound: true,
            }),
        ])
        let backendPackage
        try {
            backendPackage = JSON.parse(packageContent)
        } catch {
            throw new Error('Backend package.json at the release SHA is not valid JSON.')
        }
        const releaseVersion = tag.slice(1)
        if (backendPackage.version !== releaseVersion) {
            return {
                ...noRelease,
                reference: tag,
                repositoryAccess: 'available',
                identity: 'mismatch',
                version: backendPackage.version ?? null,
                sourceSha: tagCommitSha,
                releaseUrl: release.html_url ?? null,
                contractSource: contractFile ? 'available' : 'missing',
                reason: `Backend release tag ${tag} does not match package.json version ${backendPackage.version ?? '(missing)'}.`,
                blockers: [
                    'Backend release identity is inconsistent: the tag and backend package version differ.',
                    'Release-specific backend API contract compatibility evidence is missing.',
                ],
            }
        }

        const contractSource =
            contractFile?.type === 'file' && SOURCE_SHA_PATTERN.test(contractFile.sha ?? '')
                ? 'available'
                : 'missing'
        const blockers = [
            'Backend release identity does not establish frontend API compatibility; no release-specific contract compatibility evidence is available.',
        ]
        if (contractSource === 'missing') {
            blockers.push(`Backend docs/api.md was not available at ${tagCommitSha}.`)
        }
        return {
            repository: BACKEND_REPOSITORY,
            repositoryAccess: 'available',
            reference: tag,
            identity: 'verified',
            version: backendPackage.version,
            sourceSha: tagCommitSha,
            releaseUrl: release.html_url ?? null,
            contractSource,
            contractDocSha: contractFile?.sha ?? null,
            contractCompatibility: 'not-established',
            reason:
                contractSource === 'available'
                    ? 'The backend contract source is present, but no release-specific compatibility validation was verified.'
                    : 'Backend contract source and release-specific compatibility validation were not verified.',
            blockers,
        }
    } catch (error) {
        const inaccessible = error instanceof GitHubApiError
        const reason = inaccessible
            ? error.message
            : 'Backend release inspection could not be completed safely.'
        return {
            ...noRelease,
            reference: tag,
            repositoryAccess: repositoryAccessible ? 'available' : 'unavailable',
            identity: 'unverified',
            reason,
            blockers: [
                inaccessible
                    ? `Backend repository/release evidence could not be inspected (${error.message}).`
                    : `Backend release evidence could not be validated (${reason}).`,
                'Release-specific backend API contract compatibility evidence is missing.',
            ],
        }
    }
}

const escapeMarkdown = (value) =>
    String(value ?? '')
        .replaceAll('\\', '\\\\')
        .replaceAll('`', '\\`')
        .replaceAll('[', '\\[')
        .replaceAll(']', '\\]')
        .replaceAll('<', '&lt;')
        .replaceAll('>', '&gt;')
        .replaceAll('\n', ' ')
        .slice(0, 200)

const statusLabel = (status) =>
    ({
        passed: 'PASSED',
        failed: 'FAILED',
        pending: 'PENDING',
        missing: 'MISSING',
        'not-performed': 'NOT PERFORMED',
        'not-provided': 'NOT PROVIDED',
        'not-verified': 'NOT VERIFIED',
        rejected: 'REJECTED',
        'partial-or-blocked': 'PARTIAL / BLOCKED',
    })[status] ?? String(status).toUpperCase()

export const formatReleasePreview = (preview) => {
    const evidence = []
    const blockers = preview.blockers.map((blocker) => `- ${blocker}`)
    for (const check of preview.main.pushChecks) {
        evidence.push(
            `- ${check.name}: **${statusLabel(check.status)}**${check.runId ? ` (run ${check.runId})` : ''}${check.reason ? ` — ${escapeMarkdown(check.reason)}` : ''}`,
        )
    }
    const notes = preview.range.status === 'passed' ? preview.range : null
    const rangeName = notes
        ? notes.firstRelease
            ? `initial commit ${notes.baseSha} (included) through ${preview.sourceSha}`
            : `${notes.baseTag} (${notes.baseSha}) through ${preview.sourceSha}`
        : null
    const noteLines = notes
        ? notes.commits
              .slice(0, 100)
              .map(
                  ({ sha, subject }) => `- \`${sha}\` ${escapeMarkdown(subject || '(no subject)')}`,
              )
        : ['- Not generated: the release range was not verified.']
    if (notes && notes.commits.length > 100) {
        noteLines.push(`- ${notes.commits.length - 100} additional commits omitted.`)
    }

    return [
        `## Read-only frontend release preview: \`${preview.tag}\``,
        '',
        'This workflow only inspects GitHub evidence and writes this summary. It does not contact Vercel, deploy, promote, create a tag or release, or publish artifacts.',
        '',
        `- Candidate version: \`${preview.version}\``,
        `- Selected main SHA: \`${preview.sourceSha}\``,
        `- Final result: **BLOCKED**`,
        '',
        '### Main revision and required push checks',
        '',
        `- Current main tip and source validation: **${statusLabel(preview.main.revision.status)}**${preview.main.revision.reason ? ` — ${escapeMarkdown(preview.main.revision.reason)}` : ''}`,
        `- Final current-main-tip recheck: **${statusLabel(preview.main.finalTip.status)}**${preview.main.finalTip.reason ? ` — ${escapeMarkdown(preview.main.finalTip.reason)}` : ''}`,
        ...evidence,
        '',
        '### Application evidence',
        '',
        `- Main application build step: **${statusLabel(preview.application.build.status)}**${preview.application.build.reason ? ` — ${escapeMarkdown(preview.application.build.reason)}` : ''}`,
        `- Main local production-preview smoke step: **${statusLabel(preview.application.localSmoke.status)}**${preview.application.localSmoke.reason ? ` — ${escapeMarkdown(preview.application.localSmoke.reason)}` : ''}`,
        `- Staging deployment: **${statusLabel(preview.staging.application.status)}**${preview.staging.application.accepted ? ` for \`${preview.staging.sourceSha}\`` : ''}`,
        `- Production deployment/domain/smoke checks: **${statusLabel(preview.application.production.status)}**`,
        '',
        '### Storybook evidence',
        '',
        `- Main Storybook build step: **${statusLabel(preview.storybook.build.status)}**${preview.storybook.build.reason ? ` — ${escapeMarkdown(preview.storybook.build.reason)}` : ''}`,
        `- Staging deployment: **${statusLabel(preview.staging.storybook.status)}**${preview.staging.storybook.accepted ? ` for \`${preview.staging.sourceSha}\`` : ''}`,
        `- Production deployment/domain/header/smoke checks: **${statusLabel(preview.storybook.production.status)}**`,
        '',
        '### Backend release identity and API compatibility',
        '',
        `- Backend repository access: **${statusLabel(preview.backend.repositoryAccess)}**`,
        `- Published backend release identity: **${statusLabel(preview.backend.identity)}**${preview.backend.reference ? ` (\`${preview.backend.reference}\`)` : ''}`,
        `- Backend contract source: **${statusLabel(preview.backend.contractSource)}**`,
        `- Frontend/backend contract compatibility: **${statusLabel(preview.backend.contractCompatibility)}** — ${escapeMarkdown(preview.backend.reason)}`,
        '',
        '### Proposed tag and release notes',
        '',
        `- Tag availability: **${statusLabel(preview.tagCheck.status)}**${preview.tagCheck.reason ? ` — ${escapeMarkdown(preview.tagCheck.reason)}` : ''}`,
        `- Client package version at selected SHA: **${statusLabel(preview.packageCheck.status)}**${preview.packageVersion ? ` (\`${preview.packageVersion}\`)` : ''}${preview.packageCheck.reason ? ` — ${escapeMarkdown(preview.packageCheck.reason)}` : ''}`,
        `- Verified source range: ${rangeName ?? '**NOT VERIFIED**'}`,
        '',
        ...(rangeName ? noteLines : []),
        '',
        '### Missing prerequisites and blockers',
        '',
        ...(blockers.length
            ? blockers
            : [
                  '- None reported by the preview; production eligibility remains blocked in this phase.',
              ]),
        '',
        'A successful preview is not a successful release. Production checks were not performed.',
        '',
    ].join('\n')
}

export const createReleasePreview = async ({
    eventName,
    workflowRef,
    version,
    sourceSha,
    backendReleaseTag,
    stagingDeploymentRunId,
    repository = CLIENT_REPOSITORY,
    token,
    fetchImpl = fetch,
    runGitImpl = runGit,
}) => {
    const request = validateReleaseRequest({
        eventName,
        workflowRef,
        version,
        sourceSha,
        backendReleaseTag,
        stagingDeploymentRunId,
    })
    if (repository !== CLIENT_REPOSITORY) {
        throw new Error(`Release preview is restricted to ${CLIENT_REPOSITORY}.`)
    }
    if (!token) throw new Error('GITHUB_TOKEN is required for read-only client evidence.')

    const clientReader = makeReader({
        repository: CLIENT_REPOSITORY,
        token,
        fetchImpl,
        context: 'Client repository',
    })
    const pushChecks = initialPushChecks()
    let revision
    let revisionFailure
    try {
        revision = await validateRevision({
            branch: 'main',
            expectedBranch: 'main',
            repo: CLIENT_REPOSITORY,
            sha: request.sourceSha,
            token,
            fetchImpl: clientReader.safeFetch,
            pollIntervalMs: 0,
            timeoutMs: 0,
        })
        for (const [index, check] of pushChecks.entries()) {
            check.status = 'passed'
            check.runId = revision.runIds[index] ?? null
        }
    } catch (error) {
        revisionFailure = classifyRevisionFailure(error)
        markKnownRevisionFailure(pushChecks, error)
    }

    const revisionStatus = revision
        ? { status: 'passed', reason: null }
        : {
              status: revisionFailure.status,
              reason: revisionFailure.reason,
          }
    const application = {
        build: { status: 'not-performed', reason: 'Required main CI checks did not pass.' },
        localSmoke: { status: 'not-performed', reason: 'Required main CI checks did not pass.' },
        production: { status: 'not-performed' },
    }
    const storybook = {
        build: { status: 'not-performed', reason: 'Required main CI checks did not pass.' },
        production: { status: 'not-performed' },
    }
    if (revision) {
        const buildEvidence = await readApplicationBuildEvidence(clientReader, revision.runIds[0])
        application.build = buildEvidence.applicationBuild
        application.localSmoke = buildEvidence.applicationSmoke
        storybook.build = buildEvidence.storybookBuild
    } else {
        application.build = {
            status: 'not-verified',
            reason: 'Build checks were not verified because main revision validation did not pass.',
        }
        application.localSmoke = {
            status: 'not-verified',
            reason: 'Production-preview smoke checks were not verified because main revision validation did not pass.',
        }
        storybook.build = {
            status: 'not-verified',
            reason: 'The Storybook build was not verified because main revision validation did not pass.',
        }
    }

    let packageCheck = {
        status: 'not-performed',
        reason: 'Package version lookup requires a verified current main revision.',
    }
    let packageVersion = null
    let tagCheck = {
        status: 'not-performed',
        reason: 'Tag lookup requires a verified current main revision.',
    }
    let range = {
        status: 'not-performed',
        firstRelease: false,
        baseTag: null,
        baseSha: null,
        headSha: request.sourceSha,
        commits: [],
        reason: 'Release range requires a verified current main revision.',
    }
    if (revision) {
        const [packageResult, tagResult] = await Promise.allSettled([
            readFileAtRevision(clientReader, 'package.json', request.sourceSha),
            clientReader.getJson(`/git/ref/tags/${encodeURIComponent(`v${request.version}`)}`, {
                allowNotFound: true,
            }),
        ])
        if (packageResult.status === 'fulfilled') {
            try {
                packageVersion = JSON.parse(packageResult.value.content).version
                packageCheck =
                    packageVersion === request.version
                        ? { status: 'passed', reason: null }
                        : {
                              status: 'failed',
                              reason: `Requested version ${request.version} does not match package.json version ${packageVersion ?? '(missing)'}.`,
                          }
            } catch {
                packageCheck = {
                    status: 'failed',
                    reason: 'package.json at the selected main SHA is not valid JSON.',
                }
            }
        } else {
            packageCheck = {
                status: 'failed',
                reason: packageResult.reason.message,
            }
        }

        if (tagResult.status === 'fulfilled') {
            tagCheck = tagResult.value
                ? {
                      status: 'failed',
                      reason: `Release tag v${request.version} already exists.`,
                  }
                : { status: 'passed', reason: null }
        } else {
            tagCheck = { status: 'failed', reason: tagResult.reason.message }
        }

        if (packageCheck.status === 'passed' && tagCheck.status === 'passed') {
            try {
                range = {
                    status: 'passed',
                    ...buildReleaseRange({
                        sourceSha: request.sourceSha,
                        version: request.version,
                        runGitImpl,
                    }),
                    reason: null,
                }
                if (range.baseTag) {
                    const remoteBaseSha = await resolveRemoteTagCommit(clientReader, range.baseTag)
                    if (remoteBaseSha !== range.baseSha) {
                        throw new Error(
                            'The previous release tag does not match the verified Git range.',
                        )
                    }
                }
            } catch (error) {
                range = {
                    status: 'failed',
                    firstRelease: false,
                    baseTag: null,
                    baseSha: null,
                    headSha: request.sourceSha,
                    commits: [],
                    reason: error.message,
                }
            }
        } else {
            range = {
                ...range,
                status: 'not-performed',
                reason: 'The range was not generated because version or tag validation failed.',
            }
        }
    }

    const [backend, staging] = await Promise.all([
        inspectBackendRelease({
            tag: request.backendReleaseTag,
            fetchImpl,
        }),
        inspectStagingDeployment({
            runId: request.stagingDeploymentRunId,
            reader: clientReader,
            mainSourceSha: request.sourceSha,
            runGitImpl,
        }),
    ])

    let finalMainTip = {
        status: 'not-performed',
        sourceSha: request.sourceSha,
        observedSha: null,
        reason: 'The final main-tip recheck requires a verified main revision.',
    }
    if (revision) {
        try {
            const branch = await clientReader.getJson('/branches/main')
            const observedSha = branch.commit?.sha?.toLowerCase()
            finalMainTip = SOURCE_SHA_PATTERN.test(observedSha ?? '')
                ? {
                      status: observedSha === request.sourceSha ? 'passed' : 'failed',
                      sourceSha: request.sourceSha,
                      observedSha,
                      reason:
                          observedSha === request.sourceSha
                              ? null
                              : 'The main branch moved while the preview was running.',
                  }
                : {
                      status: 'failed',
                      sourceSha: request.sourceSha,
                      observedSha: null,
                      reason: 'The final main branch response did not contain a full commit SHA.',
                  }
        } catch (error) {
            finalMainTip = {
                status: 'failed',
                sourceSha: request.sourceSha,
                observedSha: null,
                reason: `The final main-tip recheck failed: ${error.message}`,
            }
        }
    }

    const blockers = []
    if (revisionStatus.status !== 'passed') {
        blockers.push(
            `Main revision and required push checks are ${revisionStatus.status}: ${revisionStatus.reason}`,
        )
    }
    if (finalMainTip.status !== 'passed') {
        blockers.push(
            `Final current-main-tip recheck is ${finalMainTip.status}: ${finalMainTip.reason}`,
        )
    }
    for (const check of pushChecks) {
        if (check.status !== 'passed') {
            blockers.push(
                `${check.name} is ${check.status}${check.reason ? `: ${check.reason}` : '.'}`,
            )
        }
    }
    if (application.build.status !== 'passed') {
        blockers.push(`Application main build evidence is ${application.build.status}.`)
    }
    if (application.localSmoke.status !== 'passed') {
        blockers.push(
            `Application local production-preview smoke evidence is ${application.localSmoke.status}.`,
        )
    }
    if (storybook.build.status !== 'passed') {
        blockers.push(`Storybook main build evidence is ${storybook.build.status}.`)
    }
    if (packageCheck.status !== 'passed') blockers.push(packageCheck.reason)
    if (tagCheck.status !== 'passed') blockers.push(tagCheck.reason)
    if (range.status !== 'passed') blockers.push(range.reason)
    if (!staging.application.accepted) {
        blockers.push(
            `Application staging deployment evidence is ${staging.application.status}${staging.reason ? `: ${staging.reason}` : '.'}`,
        )
    }
    if (!staging.storybook.accepted) {
        blockers.push(
            `Storybook staging deployment evidence is ${staging.storybook.status}${staging.reason ? `: ${staging.reason}` : '.'}`,
        )
    }
    blockers.push(...backend.blockers)
    blockers.push(
        'Production application and Storybook deployments, domains, protection, and smoke checks were not performed.',
    )
    blockers.push(
        'This preview does not gate the independent manual production path in vercel-deploy.yml; production deployment policy remains unenforced by this workflow.',
    )
    blockers.push(
        'Production approval, application/Storybook target isolation, exact prebuilt artifact identity, and one-sided deployment recovery remain outstanding.',
    )

    return {
        previewGenerated: true,
        finalResult: 'BLOCKED',
        releaseEligible: false,
        repository,
        version: request.version,
        tag: `v${request.version}`,
        sourceSha: request.sourceSha,
        main: {
            revision: revisionStatus,
            finalTip: finalMainTip,
            pushChecks,
        },
        application,
        storybook,
        staging,
        backend,
        packageVersion,
        packageCheck,
        tagCheck,
        range,
        blockers,
    }
}

export const runReleasePreview = async (environment = process.env) => {
    try {
        const preview = await createReleasePreview({
            eventName: environment['GITHUB_EVENT_NAME'],
            workflowRef: environment['GITHUB_REF_NAME'],
            version: environment['RELEASE_VERSION'],
            sourceSha: environment['RELEASE_SOURCE_SHA'],
            backendReleaseTag: environment['BACKEND_RELEASE_TAG'],
            stagingDeploymentRunId: environment['STAGING_DEPLOYMENT_RUN_ID'],
            repository: environment['GITHUB_REPOSITORY'],
            token: environment['GITHUB_TOKEN'],
        })
        const summary = formatReleasePreview(preview)
        if (environment['GITHUB_STEP_SUMMARY']) {
            appendFileSync(environment['GITHUB_STEP_SUMMARY'], summary, {
                encoding: 'utf8',
                mode: 0o600,
            })
        } else {
            console.log(summary)
        }
        console.log(
            JSON.stringify({
                previewGenerated: true,
                version: preview.version,
                sourceSha: preview.sourceSha,
                finalResult: 'BLOCKED',
                blockerCount: preview.blockers.length,
            }),
        )
    } catch (error) {
        console.error(`Release preview failed: ${error.message}`)
        process.exitCode = 1
    }
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
    await runReleasePreview()
}
