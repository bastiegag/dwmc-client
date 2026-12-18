import { useEffect, useState } from 'react'

import { getCurrentMonth } from '../utils/month.utils'

const MAX_TIMEOUT_DELAY = 2_147_483_647

const getNextMonthRolloverDelay = () => {
    const now = new Date()
    const nextMonth = new Date(now.getFullYear(), now.getMonth() + 1, 1)
    return Math.min(MAX_TIMEOUT_DELAY, Math.max(1, nextMonth.getTime() - now.getTime() + 1))
}

export const useCurrentMonth = () => {
    const [month, setMonth] = useState(getCurrentMonth)

    useEffect(() => {
        let rolloverTimer: number | undefined

        const scheduleRollover = () => {
            if (rolloverTimer !== undefined) window.clearTimeout(rolloverTimer)
            rolloverTimer = window.setTimeout(() => {
                setMonth(getCurrentMonth())
                scheduleRollover()
            }, getNextMonthRolloverDelay())
        }

        const refreshCurrentMonth = () => {
            setMonth(getCurrentMonth())
            scheduleRollover()
        }

        const handleVisibilityChange = () => {
            if (document.visibilityState === 'visible') refreshCurrentMonth()
        }

        window.addEventListener('focus', refreshCurrentMonth)
        document.addEventListener('visibilitychange', handleVisibilityChange)
        scheduleRollover()

        return () => {
            window.removeEventListener('focus', refreshCurrentMonth)
            document.removeEventListener('visibilitychange', handleVisibilityChange)
            if (rolloverTimer !== undefined) window.clearTimeout(rolloverTimer)
        }
    }, [])

    return month
}
