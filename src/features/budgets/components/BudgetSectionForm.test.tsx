import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'

import { formatMonthLabel } from '@/shared/month'
import { render, screen } from '@/test/utils/render'

import { BudgetSectionForm } from './BudgetSectionForm'

describe('BudgetSectionForm', () => {
    it('trims and submits a section name with the captured month', async () => {
        const user = userEvent.setup()
        const onSubmit = vi.fn()
        render(
            <BudgetSectionForm
                mode="create"
                initialValues={{ name: '', month: '2026-06' }}
                onCancel={vi.fn()}
                onSubmit={onSubmit}
            />,
        )

        await user.type(screen.getByRole('textbox', { name: 'Section name' }), '  Household  ')
        await user.click(screen.getByRole('button', { name: 'Create section' }))

        expect(screen.getByText('Budget month').parentElement).toHaveTextContent(
            formatMonthLabel('2026-06'),
        )
        expect(onSubmit).toHaveBeenCalledWith({ name: 'Household', month: '2026-06' })
    })

    it('requires a non-empty name and limits the input to 80 characters', async () => {
        const user = userEvent.setup()
        const onSubmit = vi.fn()
        render(
            <BudgetSectionForm
                mode="create"
                initialValues={{ name: '', month: '2026-06' }}
                onCancel={vi.fn()}
                onSubmit={onSubmit}
            />,
        )

        await user.type(screen.getByRole('textbox', { name: 'Section name' }), '   ')
        await user.click(screen.getByRole('button', { name: 'Create section' }))
        expect(await screen.findByText('Section name is required')).toBeInTheDocument()
        expect(onSubmit).not.toHaveBeenCalled()

        const name = screen.getByRole('textbox', { name: 'Section name' })
        expect(name).toHaveAttribute('maxLength', '80')
        await user.clear(name)
        await user.type(name, 'A'.repeat(81))
        expect(name).toHaveValue('A'.repeat(80))
    })
})
