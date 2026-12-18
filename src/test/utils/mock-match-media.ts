export const mockMatchMedia = (matches: boolean) => {
    const original = window.matchMedia
    Object.defineProperty(window, 'matchMedia', {
        configurable: true,
        value: (query: string) => ({
            matches,
            media: query,
            onchange: null,
            addEventListener: () => undefined,
            removeEventListener: () => undefined,
            addListener: () => undefined,
            removeListener: () => undefined,
            dispatchEvent: () => false,
        }),
    })

    return () => {
        if (typeof original === 'function') {
            Object.defineProperty(window, 'matchMedia', {
                configurable: true,
                value: original,
            })
        } else {
            Reflect.deleteProperty(window, 'matchMedia')
        }
    }
}
