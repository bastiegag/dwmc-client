import type { Category } from '@/features/categories/types'

import type { SemanticColor } from '@/shared/semantic-colors'

import { CategoryItem } from './CategoryItem'

type CategoryListProps = {
    categories: Category[]
    sectionColor: SemanticColor
    onEditCategory: (category: Category) => void
}

export const CategoryList = ({ categories, sectionColor, onEditCategory }: CategoryListProps) => {
    if (categories.length === 0) {
        return (
            <p className="py-3 text-sm text-muted-foreground">No categories in this section yet.</p>
        )
    }

    return (
        <ul className="space-y-1" aria-label="Categories list">
            {categories.map((category) => (
                <CategoryItem
                    key={category.id}
                    category={category}
                    sectionColor={sectionColor}
                    onEdit={onEditCategory}
                />
            ))}
        </ul>
    )
}
