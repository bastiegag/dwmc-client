export const getTransactionDescription = (
    merchant: string | null,
    note: string | null,
): string | undefined => {
    if (merchant?.trim()) return merchant
    if (note?.trim()) return note
    return undefined
}
