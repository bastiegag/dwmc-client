export const getSearchWithoutPage = (search: string): string => {
    const searchParams = new URLSearchParams(search)
    searchParams.delete('page')
    const serialized = searchParams.toString()
    return serialized ? `?${serialized}` : ''
}
