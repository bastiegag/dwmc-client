import type { FinanceIconName } from '@/shared/finance-icons'

export type Category = {
    id: string
    name: string
    icon: FinanceIconName
    sectionId: string
    isSystem: boolean
    createdAt: string
    updatedAt: string
}

export type CreateCategoryInput = Pick<Category, 'name' | 'icon' | 'sectionId'>
export type UpdateCategoryInput = Partial<CreateCategoryInput>
