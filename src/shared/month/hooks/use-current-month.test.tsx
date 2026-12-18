import { act, renderHook } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { useCurrentMonth } from './use-current-month'

describe('useCurrentMonth', () => {
    afterEach(() => {
        vi.useRealTimers()
    })

    it('updates at the local start of a new month and cleans up its timer', () => {
        vi.useFakeTimers()
        vi.setSystemTime(new Date(2026, 9, 31, 23, 59, 59))

        const { result, unmount } = renderHook(() => useCurrentMonth())
        expect(result.current).toBe('2026-10')

        act(() => {
            vi.advanceTimersByTime(1001)
        })

        expect(result.current).toBe('2026-11')
        unmount()
        expect(vi.getTimerCount()).toBe(0)
    })

    it('safely reschedules when the next month is beyond the timer delay limit', () => {
        vi.useFakeTimers()
        vi.setSystemTime(new Date(2026, 0, 1, 0, 0))

        const { result, unmount } = renderHook(() => useCurrentMonth())
        act(() => {
            vi.advanceTimersByTime(2_147_483_647)
        })

        expect(result.current).toBe('2026-01')
        unmount()
    })

    it('refreshes on focus and when the document becomes visible', () => {
        vi.useFakeTimers()
        vi.setSystemTime(new Date(2026, 4, 31, 23, 59, 59))

        const { result } = renderHook(() => useCurrentMonth())
        expect(result.current).toBe('2026-05')

        vi.setSystemTime(new Date(2026, 5, 1, 0, 0, 5))
        act(() => {
            window.dispatchEvent(new Event('focus'))
        })
        expect(result.current).toBe('2026-06')

        vi.setSystemTime(new Date(2026, 6, 1, 0, 0, 5))
        act(() => {
            document.dispatchEvent(new Event('visibilitychange'))
        })
        expect(result.current).toBe('2026-07')
    })
})
