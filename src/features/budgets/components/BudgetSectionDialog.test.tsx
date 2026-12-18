import { describe, expect, it, vi } from 'vitest'
import { axe } from 'vitest-axe'

import { render, screen } from '@/test/utils/render'

import { BudgetSectionDialog } from './BudgetSectionDialog'

describe('BudgetSectionDialog', () => {
    it('provides an accessible section form dialog', async () => {
        render(
            <BudgetSectionDialog
                open
                mode="create"
                initialValues={{ name: '', month: '2026-06' }}
                onOpenChange={vi.fn()}
                onSubmit={vi.fn()}
            />,
        )

        expect(screen.getByRole('dialog', { name: 'Add budget section' })).toBeInTheDocument()
        expect((await axe(document.body)).violations).toHaveLength(0)
    })
})
