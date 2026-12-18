import { useEffect, useState } from 'react'

const MOBILE_QUERY = '(max-width: 1023px)'

export const useIsMobile = () => {
    const [isMobile, setIsMobile] = useState(false)

    useEffect(() => {
        if (typeof window.matchMedia !== 'function') return

        const mediaQuery = window.matchMedia(MOBILE_QUERY)
        const update = () => setIsMobile(mediaQuery.matches)
        update()
        mediaQuery.addEventListener('change', update)

        return () => mediaQuery.removeEventListener('change', update)
    }, [])

    return isMobile
}
