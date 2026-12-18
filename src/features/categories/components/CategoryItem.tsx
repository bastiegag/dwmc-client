import { ChevronRight } from 'lucide-react'

import { Badge, FinanceIcon } from '@/components/ui'

import type { Category } from '@/features/categories/types'

import type { SemanticColor } from '@/shared/semantic-colors'

type CategoryItemProps = {
    category: Category
    sectionColor: SemanticColor
    onEdit: (category: Category) => void
}

export const CategoryItem = ({ category, sectionColor, onEdit }: CategoryItemProps) => {
    return (
        <li className="flex min-w-0 items-center gap-1">
            <button
                type="button"
                className="flex min-h-12 min-w-0 flex-1 items-center gap-3 rounded-md px-2 py-2 text-left transition-colors hover:bg-accent/70 active:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-card motion-reduce:transition-none"
                onClick={() => onEdit(category)}
                aria-label={`Edit category ${category.name}`}
            >
                <FinanceIcon icon={category.icon} color={sectionColor} />
                <span className="flex min-w-0 flex-1 flex-wrap items-center gap-x-2 gap-y-1">
                    <span className="break-words text-sm font-medium">{category.name}</span>
                    {category.isSystem ? <Badge variant="outline">Default</Badge> : null}
                </span>
                <ChevronRight
                    className="size-4 shrink-0 text-muted-foreground"
                    aria-hidden="true"
                />
            </button>
        </li>
    )
}
