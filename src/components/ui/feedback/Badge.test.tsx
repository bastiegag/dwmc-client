import { describe, expect, it } from 'vitest'

import { render, screen } from '@/test/utils/render'

import { Badge } from './Badge'

describe('Badge', () => {
    it('uses the compact standard presentation', () => {
        render(<Badge>Read-only</Badge>)

        const badge = screen.getByText('Read-only')
        expect(badge).toHaveClass(
            'rounded-full',
            'px-2',
            'py-0',
            'text-xs',
            'font-medium',
            'leading-4',
            'whitespace-nowrap',
        )
    })

    it('preserves semantic variants and icon content', () => {
        render(
            <Badge variant="success">
                <span aria-hidden="true">✓</span>
                Saved
            </Badge>,
        )

        const badge = screen.getByText('Saved')
        expect(badge).toHaveClass('bg-success', 'text-success-foreground')
        expect(badge).toHaveTextContent('✓Saved')
    })
})
