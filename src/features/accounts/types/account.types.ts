import type { FinanceIconName } from '@/shared/finance-icons'
import type { SemanticColor } from '@/shared/semantic-colors'

export type Account = {
    id: string
    name: string
    isSystem: boolean
    currentBalance: number
    goal: number | null
    color: SemanticColor
    icon: FinanceIconName
    createdAt: string
    updatedAt: string
}

export type CreateAccountPayload = {
    name: string
    currentBalance?: number
    goal?: number | null
    color: SemanticColor
    icon: FinanceIconName
}

export type UpdateAccountPayload = {
    name?: string
    currentBalance?: number
    goal?: number | null
    color?: SemanticColor
    icon?: FinanceIconName
}
