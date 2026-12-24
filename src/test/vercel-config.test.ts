import { describe, expect, it } from 'vitest'

import vercelConfigJson from '../../vercel.json?raw'

type VercelConfig = {
    headers?: Array<{
        source: string
        headers: Array<{
            key: string
            value: string
        }>
    }>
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

    it('applies the required application security headers to every route', () => {
        const config = JSON.parse(vercelConfigJson) as VercelConfig

        expect(config.headers).toEqual([
            {
                source: '/(.*)',
                headers: [
                    { key: 'Strict-Transport-Security', value: 'max-age=31536000' },
                    { key: 'X-Content-Type-Options', value: 'nosniff' },
                    { key: 'X-Frame-Options', value: 'DENY' },
                    { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
                    {
                        key: 'Permissions-Policy',
                        value: 'camera=(), geolocation=(), microphone=()',
                    },
                ],
            },
        ])
    })
})
