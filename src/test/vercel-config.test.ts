import { describe, expect, it } from 'vitest'

import vercelConfigJson from '../../vercel.json?raw'

type VercelConfig = {
    rewrites?: Array<{
        source: string
        destination: string
    }>
}

describe('Vercel SPA routing configuration', () => {
    it('rewrites requests to the SPA entry point without changing the route URL', () => {
        const config = JSON.parse(vercelConfigJson) as VercelConfig

        expect(config.rewrites).toEqual([
            {
                source: '/(.*)',
                destination: '/index.html',
            },
        ])
    })
})
