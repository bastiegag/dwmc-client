import { Pencil, Plus } from 'lucide-react'

import { Badge, Button, Card } from '@/components/ui'

import type { SectionWithCategories } from '@/features/categories/types'

import { CategoryList } from './CategoryList'

type SectionCardProps = {
    section: SectionWithCategories
    onEditSection: (section: SectionWithCategories) => void
    onAddCategory: (sectionId: string) => void
    onEditCategory: (category: SectionWithCategories['categories'][number]) => void
}

export const SectionCard = ({
    section,
    onEditSection,
    onAddCategory,
    onEditCategory,
}: SectionCardProps) => {
    return (
        <Card className="min-w-0">
            <section aria-labelledby={`section-${section.id}-heading`} className="space-y-2">
                <header>
                    <h2
                        id={`section-${section.id}-heading`}
                        className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 text-base font-semibold leading-6"
                    >
                        <button
                            type="button"
                            className="inline-flex min-h-11 min-w-0 max-w-full shrink whitespace-normal items-center gap-1.5 rounded-md text-left transition-colors hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-card motion-reduce:transition-none"
                            aria-label={`Edit section ${section.name}`}
                            onClick={() => onEditSection(section)}
                        >
                            <span className="min-w-0 break-words">{section.name}</span>
                            <Pencil className="size-3.5 shrink-0" aria-hidden="true" />
                        </button>
                        {section.isSystem ? <Badge variant="outline">Default</Badge> : null}
                    </h2>
                </header>
                <CategoryList
                    categories={section.categories}
                    sectionColor={section.color}
                    onEditCategory={onEditCategory}
                />
                <Button
                    type="button"
                    variant="link"
                    className="min-h-11 w-full justify-start"
                    aria-label={`Add category to ${section.name}`}
                    onClick={() => onAddCategory(section.id)}
                >
                    <Plus aria-hidden="true" />
                    Add category
                </Button>
            </section>
        </Card>
    )
}
