import { describe, expect, it } from 'vitest'

import { render, screen } from '@/test/utils/render'

import { Progress } from './Progress'

describe('Progress', () => {
    it('clamps values above 100%', () => {
        render(<Progress value={150} />)

        expect(screen.getByRole('progressbar').firstElementChild).toHaveStyle({
            width: '100%',
            transform: 'translateX(-0%)',
        })
    })

    it('clamps values below 0%', () => {
        render(<Progress value={-10} />)

        expect(screen.getByRole('progressbar').firstElementChild).toHaveStyle({
            transform: 'translateX(-100%)',
        })
    })

    it('fills the track at exactly 100%', () => {
        render(<Progress value={100} />)

        expect(screen.getByRole('progressbar').firstElementChild).toHaveStyle({
            transform: 'translateX(-0%)',
        })
    })

    it('applies the selected color to the indicator', () => {
        render(<Progress value={50} color="success" />)

        expect(screen.getByRole('progressbar').firstElementChild).toHaveClass('bg-success')
    })

    it('applies animated diagonal stripes to the indicator', () => {
        render(<Progress value={50} />)

        expect(screen.getByRole('progressbar').firstElementChild).toHaveClass('progress-stripe')
    })

    it('supports indeterminate progress without announcing a numeric value', () => {
        render(<Progress value={null} aria-label="Loading progress" />)

        expect(screen.getByRole('progressbar', { name: 'Loading progress' })).not.toHaveAttribute(
            'aria-valuenow',
        )
    })
})
