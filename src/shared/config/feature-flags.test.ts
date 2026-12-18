import { describe, expect, it } from 'vitest'

import { resolveFeatureFlags } from './feature-flags'

describe('feature flags', () => {
    it('enables signup only for the explicit true value', () => {
        expect(resolveFeatureFlags('true').signup).toBe(true)
    })

    it.each(['false', 'TRUE', '1', 'invalid'])('keeps signup disabled for %s', (value) => {
        expect(resolveFeatureFlags(value).signup).toBe(false)
    })

    it('defaults signup to disabled when the environment value is missing', () => {
        expect(resolveFeatureFlags(undefined).signup).toBe(false)
    })
})
