import { spawnSync } from 'node:child_process'
import { readdir, readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { brotliCompressSync, constants, gzipSync } from 'node:zlib'

const projectDirectory = process.cwd()
const distributionDirectory = join(projectDirectory, 'dist')
const assetsDirectory = join(distributionDirectory, 'assets')
const manifestPath = join(distributionDirectory, '.vite', 'manifest.json')
const moduleReportPath = join(distributionDirectory, '.vite', 'bundle-modules.json')
const viteWarningThresholdBytes = 500 * 1000
const kibibyte = 1024

if (process.argv.includes('--build')) {
    const npmCliPath = process.env.npm_execpath
    if (!npmCliPath) {
        throw new Error('Run the build mode through `npm run profile:build`.')
    }

    const build = spawnSync(process.execPath, [npmCliPath, 'run', 'build', '--', '--manifest'], {
        env: { ...process.env, BUNDLE_PROFILE: '1' },
        stdio: 'inherit',
    })

    if (build.error) throw build.error
    if (build.status !== 0) {
        throw new Error(`Production build failed with status ${build.status ?? 'unknown'}.`)
    }
}

const formatSize = (bytes) => `${(bytes / kibibyte).toFixed(1)} KiB`
const sumMetrics = (metrics) =>
    metrics.reduce(
        (sum, metric) => ({
            bytes: sum.bytes + metric.bytes,
            gzip: sum.gzip + metric.gzip,
            brotli: sum.brotli + metric.brotli,
        }),
        { bytes: 0, gzip: 0, brotli: 0 },
    )
const formatMetrics = ({ bytes, gzip, brotli }) =>
    `${formatSize(bytes)} raw, ${formatSize(gzip)} gzip, ${formatSize(brotli)} Brotli`

const assetNames = (await readdir(assetsDirectory)).filter((name) => /\.(?:js|css)$/.test(name))
const assets = await Promise.all(
    assetNames.map(async (name) => {
        const data = await readFile(join(assetsDirectory, name))
        return {
            name: `assets/${name}`,
            bytes: data.byteLength,
            gzip: gzipSync(data).byteLength,
            brotli: brotliCompressSync(data, {
                params: { [constants.BROTLI_PARAM_QUALITY]: 11 },
            }).byteLength,
        }
    }),
)
const metricsByFile = new Map(assets.map((asset) => [asset.name, asset]))
const javascriptAssets = assets.filter(({ name }) => name.endsWith('.js'))
const cssAssets = assets.filter(({ name }) => name.endsWith('.css'))
const largestAssets = [...assets].sort((left, right) => right.bytes - left.bytes)
const largeAssets = javascriptAssets.filter(({ bytes }) => bytes > viteWarningThresholdBytes)

console.log('Production bundle assets (raw sizes are binary KiB):')
console.log(
    `  JavaScript: ${javascriptAssets.length} assets; ${formatMetrics(sumMetrics(javascriptAssets))}`,
)
console.log(`  CSS:        ${cssAssets.length} assets; ${formatMetrics(sumMetrics(cssAssets))}`)
console.log(
    '  Compression estimates use Node gzip level 6 and Brotli quality 11, compressed per asset; these are not network measurements.',
)
console.log('\nLargest assets:')
for (const asset of largestAssets.slice(0, 10)) {
    console.log(`  ${formatSize(asset.bytes).padStart(10)}  ${asset.name}`)
}

console.log(
    `\nAssets above Vite's 500 kB JavaScript warning threshold (${formatSize(viteWarningThresholdBytes)}):`,
)
if (largeAssets.length === 0) {
    console.log('  none')
} else {
    for (const asset of largeAssets) {
        console.log(`  ${formatSize(asset.bytes).padStart(10)}  ${asset.name}`)
    }
}

const manifest = JSON.parse(await readFile(manifestPath, 'utf8'))
const moduleReport = JSON.parse(await readFile(moduleReportPath, 'utf8'))

const collectStaticFiles = (entryKeys) => {
    const visited = new Set()
    const files = new Set()

    const visit = (key) => {
        if (visited.has(key)) return

        const entry = manifest[key]
        if (!entry) throw new Error(`Bundle manifest is missing import "${key}".`)
        visited.add(key)

        for (const file of [entry.file, ...(entry.css ?? []), ...(entry.assets ?? [])]) {
            if (metricsByFile.has(file)) files.add(file)
        }

        for (const importedKey of entry.imports ?? []) visit(importedKey)
    }

    for (const key of entryKeys) visit(key)
    return files
}

const findManifestEntriesForModule = (sourcePath) => {
    if (manifest[sourcePath]) return [sourcePath]

    const chunkFiles = new Set(
        moduleReport
            .filter((chunk) => chunk.modules.some((module) => module.id === sourcePath))
            .map((chunk) => chunk.file),
    )
    const entryKeys = Object.entries(manifest)
        .filter(([, entry]) => chunkFiles.has(entry.file))
        .map(([key]) => key)

    if (entryKeys.length === 0) {
        throw new Error(`Could not map route module to a production chunk: ${sourcePath}`)
    }

    return entryKeys
}

const initialEntryKey = Object.keys(manifest).find(
    (key) => key === 'index.html' && manifest[key].isEntry,
)
if (!initialEntryKey) throw new Error('Could not find the production HTML entry in the manifest.')

const initialFiles = collectStaticFiles([initialEntryKey])
const metricForFiles = (files, extension) =>
    sumMetrics(
        [...files]
            .filter((file) => file.endsWith(extension))
            .map((file) => metricsByFile.get(file))
            .filter(Boolean),
    )
const initialJavascript = metricForFiles(initialFiles, '.js')
const initialCss = metricForFiles(initialFiles, '.css')

console.log('\nInitial entry static dependency closure (dynamic imports excluded):')
console.log(`  JavaScript: ${formatMetrics(initialJavascript)}`)
console.log(`  CSS:        ${formatMetrics(initialCss)}`)

const routeDefinitions = [
    { name: 'Login', entries: ['src/features/auth/pages/LoginPage.tsx'] },
    { name: 'Dashboard', entries: ['src/features/dashboard/pages/DashboardPage.tsx'] },
    {
        name: 'Transactions Overview',
        entries: [
            'src/features/transactions/layouts/TransactionsLayout.tsx',
            'src/features/transactions/pages/TransactionsOverviewPage.tsx',
        ],
    },
    {
        name: 'Transactions History',
        entries: [
            'src/features/transactions/layouts/TransactionsLayout.tsx',
            'src/features/transactions/pages/TransactionsPage.tsx',
        ],
    },
    {
        name: 'Budgets Plan',
        entries: [
            'src/features/budgets/layouts/BudgetsLayout.tsx',
            'src/features/budgets/pages/BudgetPlanPage.tsx',
        ],
    },
    {
        name: 'Budgets Remaining',
        entries: [
            'src/features/budgets/layouts/BudgetsLayout.tsx',
            'src/features/budgets/pages/BudgetRemainingPage.tsx',
        ],
    },
    { name: 'Accounts', entries: ['src/features/accounts/pages/AccountsPage.tsx'] },
    { name: 'Categories', entries: ['src/features/categories/pages/CategoriesPage.tsx'] },
    { name: 'Settings', entries: ['src/features/settings/index.ts'] },
    { name: 'Profile', entries: ['src/features/profile/pages/ProfilePage.tsx'] },
]

const routeClosures = routeDefinitions.map(({ name, entries }) => {
    const entryKeys = entries.flatMap(findManifestEntriesForModule)
    const isLazy = entries.every((entry) => manifest[entry]?.isDynamicEntry)
    const routeFiles = collectStaticFiles(entryKeys)
    const incrementalFiles = new Set([...routeFiles].filter((file) => !initialFiles.has(file)))
    const loadedFiles = new Set([...initialFiles, ...routeFiles])

    return { name, isLazy, routeFiles, incrementalFiles, loadedFiles }
})

console.log('\nRoute static payloads (unique assets; nested dynamic imports excluded):')
for (const { name, isLazy, incrementalFiles, loadedFiles } of routeClosures) {
    const incrementalJavascript = metricForFiles(incrementalFiles, '.js')
    const incrementalCss = metricForFiles(incrementalFiles, '.css')
    const totalJavascript = metricForFiles(loadedFiles, '.js')
    const routeAssets = [...incrementalFiles]
        .map((file) => metricsByFile.get(file))
        .filter((asset) => asset?.name.endsWith('.js'))
        .sort((left, right) => right.bytes - left.bytes)
    const largestRouteAssets = routeAssets
        .slice(0, 4)
        .map(({ name: file, bytes }) => `${file.replace('assets/', '')} (${formatSize(bytes)})`)
    const remainingRouteAssets = routeAssets.length - largestRouteAssets.length

    console.log(
        `  ${name} (${isLazy ? 'lazy entry' : 'not fully lazy'}): +${formatMetrics(incrementalJavascript)}; ${routeAssets.length} lazy JS assets; route total ${formatSize(totalJavascript.bytes)} raw JS, ${formatSize(incrementalCss.bytes)} incremental CSS`,
    )
    if (largestRouteAssets.length > 0) {
        console.log(
            `    largest route assets: ${largestRouteAssets.join(', ')}${remainingRouteAssets > 0 ? `, +${remainingRouteAssets} more` : ''}`,
        )
    }
}

const vendorUsage = new Map()
for (const { name, routeFiles } of routeClosures) {
    for (const file of routeFiles) {
        if (!file.endsWith('.js') || !file.split('/').at(-1).startsWith('vendor')) continue
        const routes = vendorUsage.get(file) ?? new Set()
        routes.add(name)
        vendorUsage.set(file, routes)
    }
}

const sharedVendorAssets = [...vendorUsage.entries()]
    .filter(([, routes]) => routes.size > 1)
    .map(([file, routes]) => ({ ...metricsByFile.get(file), routes: routes.size }))
    .sort((left, right) => right.bytes - left.bytes)
console.log('\nVendor chunks referenced by multiple route closures (each asset counted once):')
if (sharedVendorAssets.length === 0) {
    console.log('  none')
} else {
    console.log(
        `  ${sharedVendorAssets.length} chunks; ${formatMetrics(sumMetrics(sharedVendorAssets))}`,
    )
    for (const asset of sharedVendorAssets.slice(0, 15)) {
        console.log(
            `  ${formatSize(asset.bytes).padStart(10)}  ${asset.routes} routes  ${asset.name}`,
        )
    }
}

const packageStats = new Map()
const moduleOccurrences = new Map()
for (const chunk of moduleReport) {
    for (const module of chunk.modules) {
        const packageMarker = 'node_modules/'
        const packageMarkerIndex = module.id.lastIndexOf(packageMarker)
        let packageName = 'application / generated'
        if (packageMarkerIndex >= 0) {
            const packagePath = module.id.slice(packageMarkerIndex + packageMarker.length)
            const [first, second] = packagePath.split('/')
            packageName = first.startsWith('@') ? `${first}/${second}` : first
        } else if (module.id.startsWith('src/')) {
            packageName = 'application'
        } else if (module.id.startsWith('\0')) {
            packageName = 'generated runtime'
        }

        const packageStatsRow = packageStats.get(packageName) ?? { bytes: 0, modules: 0 }
        packageStatsRow.bytes += module.renderedLength
        packageStatsRow.modules += 1
        packageStats.set(packageName, packageStatsRow)

        const occurrences = moduleOccurrences.get(module.id) ?? []
        occurrences.push({ file: chunk.file, renderedLength: module.renderedLength })
        moduleOccurrences.set(module.id, occurrences)
    }
}

const trackedPackages = [
    '@base-ui/react',
    '@supabase/supabase-js',
    '@tanstack/react-query',
    'date-fns',
    'lucide-react',
    'react',
    'react-day-picker',
    'react-dom',
    'react-hook-form',
    'react-router',
    'react-router-dom',
    'recharts',
    'zod',
]
console.log(
    '\nRolldown rendered module contributions (pre-minification estimates, grouped by package):',
)
for (const packageName of trackedPackages) {
    const stats = packageStats.get(packageName)
    console.log(
        `  ${packageName}: ${stats ? `${formatSize(stats.bytes)}, ${stats.modules} modules` : 'not emitted'}`,
    )
}
console.log('  Largest emitted packages:')
for (const [packageName, stats] of [...packageStats.entries()]
    .filter(([name]) => name !== 'application / generated')
    .sort((left, right) => right[1].bytes - left[1].bytes)
    .slice(0, 12)) {
    console.log(`  ${formatSize(stats.bytes).padStart(10)}  ${packageName}`)
}

const duplicateModules = [...moduleOccurrences.entries()]
    .filter(([, occurrences]) => occurrences.length > 1)
    .map(([id, occurrences]) => ({
        id,
        copies: occurrences.length,
        bytes: occurrences.slice(1).reduce((sum, item) => sum + item.renderedLength, 0),
    }))
    .sort((left, right) => right.bytes - left.bytes)
console.log('\nModules emitted into multiple chunks:')
if (duplicateModules.length === 0) {
    console.log('  none')
} else {
    for (const module of duplicateModules.slice(0, 10)) {
        console.log(
            `  ${module.copies} copies; ${formatSize(module.bytes)} repeated rendered code  ${module.id}`,
        )
    }
}
