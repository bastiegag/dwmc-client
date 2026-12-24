import { access, appendFile, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { pathToFileURL } from 'node:url'

const run = async () => {
    const reportPath = path.resolve(process.env.DEPLOYMENT_RESULT_PATH)
    try {
        await access(reportPath)
        return
    } catch {}

    const project = process.env.DEPLOYMENT_PROJECT
    const environment = process.env.DEPLOYMENT_ENVIRONMENT
    const isApp = project === 'app'
    const report = {
        targetEnvironment: environment,
        project,
        targetVercelOrganizationId: process.env.VERCEL_ORG_ID ?? null,
        targetVercelProjectId: process.env.VERCEL_PROJECT_ID ?? null,
        requestedCommitSha: process.env.DEPLOYMENT_COMMIT_SHA ?? null,
        actualDeployedCommitSha: null,
        actualVercelOrganizationId: null,
        actualVercelProjectId: null,
        actualVercelTarget: 'unavailable',
        assignedDomains: [],
        artifactSha256: null,
        vercelDeploymentId: null,
        deploymentStatus: 'preparation-failed',
        expectedDomain: process.env[isApp ? 'APP_EXPECTED_URL' : 'STORYBOOK_EXPECTED_URL'] ?? null,
        smokeTests: {},
        result: 'failed',
        failure: `Deployment job ended with ${process.env.JOB_RESULT ?? 'unknown'} status before smoke tests completed.`,
    }
    await writeFile(reportPath, `${JSON.stringify(report, null, 2)}\n`)
    if (process.env.GITHUB_STEP_SUMMARY) {
        await appendFile(
            process.env.GITHUB_STEP_SUMMARY,
            [
                `## Vercel ${project} deployment`,
                '',
                `- Target environment: ${environment}`,
                `- Target Vercel organization: ${report.targetVercelOrganizationId ?? 'unconfigured'}`,
                `- Target Vercel project: ${report.targetVercelProjectId ?? 'unconfigured'}`,
                `- Requested commit SHA: ${report.requestedCommitSha ?? 'unavailable'}`,
                '- Actual deployed commit SHA: unavailable',
                '- Actual Vercel organization: unavailable',
                '- Actual Vercel project: unavailable',
                '- Actual Vercel target: unavailable',
                '- Vercel deployment ID: unavailable',
                `- Deployment status: ${report.deploymentStatus}`,
                '- Assigned domains: none',
                '- Artifact SHA-256: unavailable',
                `- Expected domain: ${report.expectedDomain ?? 'unconfigured'}`,
                '- Smoke tests: not run',
                `- Result: failed (${report.failure})`,
                '',
            ].join('\n'),
        )
    }
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
    run().catch((error) => {
        console.error(error.message)
        process.exitCode = 1
    })
}
