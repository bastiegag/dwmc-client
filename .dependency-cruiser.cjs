const fs = require('node:fs')
const path = require('node:path')

const featureRoot = path.join(__dirname, 'src/features')
const featureNames = fs
    .readdirSync(featureRoot, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
const testAndStoryFiles = '(^|/)[^/]*\\.(?:test|stories)\\.tsx?$'

const noCrossFeaturePrivateImports = featureNames.map((featureName) => {
    const escapedFeatureName = escapeRegex(featureName)

    return {
        name: `no-cross-feature-private-imports-${featureName}`,
        comment: 'Cross-feature dependencies must target a feature entry point.',
        severity: 'error',
        from: {
            path: `^src/features/(?!${escapedFeatureName}/)[^/]+/`,
            pathNot: testAndStoryFiles,
        },
        to: {
            path: `^src/features/${escapedFeatureName}/`,
            pathNot: '(^|/)index\\.tsx?$',
        },
    }
})

module.exports = {
    forbidden: [
        {
            name: 'no-app-private-feature-imports',
            comment:
                'Application modules use feature entry points; the router may lazy-load route modules directly.',
            severity: 'error',
            from: {
                path: '^src/app/',
                pathNot: '^src/app/router/router\\.tsx$',
            },
            to: {
                path: '^src/features/',
                pathNot: '(^|/)index\\.tsx?$',
            },
        },
        {
            name: 'no-circular',
            comment: 'Avoid runtime and type-level dependency cycles.',
            severity: 'error',
            from: {},
            to: {
                circular: true,
            },
        },
        {
            name: 'shared-runtime-no-feature-imports',
            comment: 'Shared components and utilities must not import feature implementations.',
            severity: 'error',
            from: {
                path: '^src/(?:shared|components)/',
                pathNot: testAndStoryFiles,
            },
            to: {
                path: '^src/features/',
                dependencyTypesNot: ['type-only'],
            },
        },
        ...noCrossFeaturePrivateImports,
    ],
    options: {
        tsConfig: {
            fileName: 'tsconfig.app.json',
        },
        tsPreCompilationDeps: 'specify',
        doNotFollow: {
            path: 'node_modules',
        },
        exclude:
            '(^|/)(dist|storybook-static|[.]vercel|coverage|playwright-report|test-results)(/|$)',
    },
}
