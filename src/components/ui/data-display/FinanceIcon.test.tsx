import { describe, expect, it } from 'vitest'

import { render, screen } from '@/test/utils/render'

import { FinanceIcon } from './FinanceIcon'

describe('FinanceIcon', () => {
    it('uses the medium circular presentation by default', () => {
        const { container } = render(<FinanceIcon icon="wallet" color="primary" />)

        const icon = container.firstElementChild!
        expect(icon).toHaveClass('rounded-full', 'size-9', 'bg-primary')
        expect(icon.querySelector('svg')).toHaveClass('size-4', 'lucide-wallet')
    })

    it('supports rounded and small presentations', () => {
        const { container } = render(<FinanceIcon icon="piggy-bank" shape="rounded" size="sm" />)

        const icon = container.firstElementChild!
        expect(icon).toHaveClass('rounded-xl', 'size-7')
        expect(icon.querySelector('svg')).toHaveClass('size-3.5', 'lucide-piggy-bank')
    })

    it('falls back safely for invalid icon and color values', () => {
        const { container } = render(<FinanceIcon icon="not-a-finance-icon" color="not-a-color" />)

        const icon = container.firstElementChild!
        expect(icon).toHaveClass('bg-muted', 'text-foreground')
        expect(icon.querySelector('svg')).toHaveClass('lucide-wallet')
        expect(icon).not.toHaveAttribute('style')
    })

    it('is decorative by default and can expose a meaningful label', () => {
        const { rerender } = render(<FinanceIcon icon="wallet" />)
        expect(document.querySelector('[aria-hidden="true"]')).toBeInTheDocument()

        rerender(<FinanceIcon icon="wallet" aria-label="Primary wallet" />)
        expect(screen.getByRole('img', { name: 'Primary wallet' })).not.toHaveAttribute(
            'aria-hidden',
        )
    })
})
