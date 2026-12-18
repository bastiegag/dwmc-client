import type { Category, SectionWithCategories } from '@/features/categories/types'

import { SectionCard } from './SectionCard'

type SectionListProps = {
    sections: SectionWithCategories[]
    onEditSection: (section: SectionWithCategories) => void
    onAddCategory: (sectionId: string) => void
    onEditCategory: (category: Category) => void
}

export const SectionList = ({
    sections,
    onEditSection,
    onAddCategory,
    onEditCategory,
}: SectionListProps) => {
    return (
        <ul className="space-y-4" aria-label="Sections list">
            {sections.map((section) => (
                <li key={section.id} className="min-w-0">
                    <SectionCard
                        section={section}
                        onEditSection={onEditSection}
                        onAddCategory={onAddCategory}
                        onEditCategory={onEditCategory}
                    />
                </li>
            ))}
        </ul>
    )
}
