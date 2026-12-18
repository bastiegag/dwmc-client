import { describe, expect, it } from 'vitest'

import { render, screen } from '@/test/utils/render'

import { PageHeader } from './PageHeader'

describe('PageHeader', () => {
    it('renders without an optional description', () => {
        render(<PageHeader title="Accounts" />)

        expect(screen.getByRole('heading', { name: 'Accounts' })).toBeInTheDocument()
        expect(screen.queryByText(/manage accounts/i)).not.toBeInTheDocument()
    })

    it('visually hides the title and description while preserving the heading', () => {
        render(
            <PageHeader
                id="accounts-heading"
                title="Accounts"
                description="Manage accounts where your money lives"
                hideTitle
            />,
        )

        const heading = screen.getByRole('heading', { name: 'Accounts' })
        expect(heading).toHaveAttribute('id', 'accounts-heading')
        expect(heading).toHaveClass('sr-only')
        expect(screen.queryByText(/manage accounts/i)).not.toBeInTheDocument()
    })

    it('keeps hidden headings with visible actions compact', () => {
        render(
            <PageHeader
                id="transactions-heading"
                title="Transactions"
                description="Explore transactions"
                hideTitle
                actions={<button type="button">Add transaction</button>}
            />,
        )

        expect(screen.getByRole('heading', { name: 'Transactions' })).toHaveClass('sr-only')
        expect(screen.getByRole('button', { name: 'Add transaction' })).toBeInTheDocument()
        expect(screen.queryByText('Explore transactions')).not.toBeInTheDocument()
    })
})
