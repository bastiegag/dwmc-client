import { describe, expect, it } from 'vitest'

import { render, screen } from '@/test/utils/render'

import { CircularProgress } from './CircularProgress'

describe('CircularProgress', () => {
    it('clamps progress above and below the visible range', () => {
        const { rerender } = render(
            <CircularProgress value={150} aria-label="Over-complete progress" />,
        )
        const progress = screen.getByRole('progressbar', { name: 'Over-complete progress' })

        expect(progress).toHaveAttribute('aria-valuenow', '100')
        expect(progress.querySelector('circle:nth-of-type(2)')).not.toHaveAttribute(
            'stroke-dasharray',
        )

        rerender(<CircularProgress value={-10} aria-label="Negative progress" />)
        expect(screen.getByRole('progressbar', { name: 'Negative progress' })).toHaveAttribute(
            'aria-valuenow',
            '0',
        )
        expect(screen.getByRole('progressbar').querySelector('circle:nth-of-type(2)')).toBeNull()
    })

    it('renders zero without a progress dot and full progress as a complete ring', () => {
        const { rerender } = render(<CircularProgress value={0} aria-label="Empty progress" />)
        const emptyProgress = screen.getByRole('progressbar', { name: 'Empty progress' })

        expect(emptyProgress).toHaveAttribute('aria-valuenow', '0')
        expect(emptyProgress.querySelector('circle:nth-of-type(2)')).toBeNull()

        rerender(<CircularProgress value={100} aria-label="Full progress" />)
        const fullProgress = screen.getByRole('progressbar', { name: 'Full progress' })
        expect(fullProgress.querySelector('circle:nth-of-type(2)')).not.toHaveAttribute(
            'stroke-dashoffset',
        )
        expect(fullProgress.querySelector('circle:nth-of-type(2)')).toHaveAttribute(
            'stroke-linecap',
            'round',
        )
    })

    it('keeps rounded stroke ends for partial progress', () => {
        render(<CircularProgress value={50} aria-label="Partial progress" />)

        const indicator = screen
            .getByRole('progressbar', { name: 'Partial progress' })
            .querySelector('circle:nth-of-type(2)')
        expect(indicator).toHaveAttribute('stroke-linecap', 'round')
        expect(indicator).toHaveAttribute('stroke-dasharray', expect.any(String))
        expect(indicator).toHaveAttribute('stroke-dashoffset', expect.any(String))
    })

    it.each([null, Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY])(
        'distinguishes unavailable progress from zero for value %s',
        (value) => {
            render(<CircularProgress value={value} aria-label="Unavailable progress" />)
            const progress = screen.getByRole('progressbar', { name: 'Unavailable progress' })

            expect(progress).not.toHaveAttribute('aria-valuenow')
            expect(progress).toHaveAttribute('aria-valuetext', 'Progress unavailable')
            expect(progress.querySelector('circle')).toHaveAttribute('stroke-dasharray', '2 3')
        },
    )

    it('supports accessible value text and centered content', () => {
        render(
            <CircularProgress
                value={37.5}
                aria-label="Budget usage"
                aria-valuetext="37.5% used; over budget by $5"
            >
                <span>37.5%</span>
            </CircularProgress>,
        )

        const progress = screen.getByRole('progressbar', { name: 'Budget usage' })
        expect(progress).toHaveAttribute('aria-valuemin', '0')
        expect(progress).toHaveAttribute('aria-valuemax', '100')
        expect(progress).toHaveAttribute('aria-valuenow', '37.5')
        expect(progress).toHaveAttribute('aria-valuetext', '37.5% used; over budget by $5')
        expect(screen.getByText('37.5%').parentElement).toHaveClass('relative')
        expect(progress.querySelector('svg')).toHaveAttribute('aria-hidden', 'true')
    })

    it('applies semantic colors, indicator overrides, sizes, and layout classes', () => {
        const { rerender } = render(
            <CircularProgress
                value={50}
                color="success"
                indicatorClassName="stroke-destructive-border"
                size="sm"
                className="mx-auto"
                aria-label="Success progress"
            />,
        )
        const progress = screen.getByRole('progressbar', { name: 'Success progress' })
        const indicator = progress.querySelector('circle:nth-of-type(2)')

        expect(progress).toHaveClass('size-12', 'mx-auto')
        expect(indicator).toHaveClass('stroke-destructive-border')

        rerender(<CircularProgress value={50} size="lg" aria-label="Large progress" />)
        expect(screen.getByRole('progressbar', { name: 'Large progress' })).toHaveClass('size-20')
    })

    it.each(['sm', 'md', 'lg'] as const)('renders a complete ring at %s size', (size) => {
        render(<CircularProgress value={100} size={size} aria-label={`${size} full progress`} />)

        const progress = screen.getByRole('progressbar', { name: `${size} full progress` })
        const indicator = progress.querySelector('circle:nth-of-type(2)')
        expect(indicator).not.toHaveAttribute('stroke-dasharray')
        expect(indicator).not.toHaveAttribute('stroke-dashoffset')
    })
})
