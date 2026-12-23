import { createHash } from 'node:crypto'
import { cp, mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const repositoryRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const storybookDirectory = path.join(repositoryRoot, 'storybook-static')
const outputDirectory = path.join(repositoryRoot, '.vercel/output')
const staticDirectory = path.join(outputDirectory, 'static')

const getHtmlFiles = async (directory) => {
    const entries = await readdir(directory, { withFileTypes: true })
    const nestedFiles = await Promise.all(
        entries.map(async (entry) => {
            const entryPath = path.join(directory, entry.name)

            if (entry.isDirectory()) {
                return getHtmlFiles(entryPath)
            }

            return entry.isFile() && entry.name.endsWith('.html') ? [entryPath] : []
        }),
    )

    return nestedFiles.flat()
}

const scriptHashes = new Set()

for (const htmlFile of await getHtmlFiles(storybookDirectory)) {
    const html = await readFile(htmlFile, 'utf8')

    for (const match of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script(?:\s+[^>]*)?\s*>/gi)) {
        if (/(?:^|\s)src\s*=/i.test(match[1])) continue

        const hash = createHash('sha256').update(match[2]).digest('base64')
        scriptHashes.add(`'sha256-${hash}'`)
    }
}

const contentSecurityPolicy = [
    "default-src 'self'",
    "base-uri 'self'",
    "connect-src 'self' https://fonts.googleapis.com",
    "font-src 'self' https://fonts.gstatic.com",
    "form-action 'self'",
    "frame-ancestors 'self'",
    "frame-src 'self'",
    "img-src 'self' data: blob:",
    "object-src 'none'",
    `script-src 'self' ${[...scriptHashes].sort().join(' ')}`.trim(),
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
    "worker-src 'self' blob:",
].join('; ')

const configuration = {
    version: 3,
    routes: [
        {
            src: '/(.*)',
            headers: {
                'Content-Security-Policy': contentSecurityPolicy,
                'Permissions-Policy': 'camera=(), geolocation=(), microphone=()',
                'Referrer-Policy': 'strict-origin-when-cross-origin',
                'X-Content-Type-Options': 'nosniff',
                'X-Frame-Options': 'SAMEORIGIN',
            },
            continue: true,
        },
        { handle: 'filesystem' },
    ],
}

await rm(outputDirectory, { recursive: true, force: true })
await mkdir(staticDirectory, { recursive: true })
await cp(storybookDirectory, staticDirectory, { recursive: true })
await writeFile(
    path.join(outputDirectory, 'config.json'),
    `${JSON.stringify(configuration, null, 2)}\n`,
)
