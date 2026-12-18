import { describe, expect, it } from 'vitest'

import { FormField } from '@/components/form/FormField'

import { render, screen } from '@/test/utils/render'

describe('FormField', () => {
    it('associates the visible label with a native control', () => {
        render(
            <FormField id="username" label="Username">
                {(controlProps) => <input {...controlProps} />}
            </FormField>,
        )

        const input = screen.getByRole('textbox', { name: 'Username' })
        expect(input).toHaveAttribute('id', 'username')
        expect(input).toHaveAttribute('aria-labelledby', 'username-label')
    })

    it('associates descriptions and errors with the control', () => {
        render(
            <FormField
                id="username"
                label="Username"
                description="Use your public profile name."
                error="This name is unavailable."
            >
                {(controlProps) => <input {...controlProps} />}
            </FormField>,
        )

        const input = screen.getByRole('textbox', { name: 'Username' })
        expect(input).toHaveAttribute('aria-describedby', 'username-description username-error')
        expect(input).toHaveAttribute('aria-invalid', 'true')
        expect(screen.getAllByRole('alert')).toHaveLength(1)
        expect(screen.getByRole('alert')).toHaveTextContent('This name is unavailable.')
    })

    it('merges and deduplicates external description IDs with generated IDs', () => {
        render(
            <>
                <span id="external-help">Additional instructions.</span>
                <FormField
                    id="account"
                    label="Account"
                    description="Choose an account."
                    error="Select an active account."
                    aria-describedby="external-help account-description external-help"
                >
                    {(controlProps) => <input {...controlProps} />}
                </FormField>
            </>,
        )

        const input = screen.getByRole('textbox', { name: 'Account' })
        expect(input).toHaveAttribute(
            'aria-describedby',
            'external-help account-description account-error',
        )
    })

    it('does not reference descriptions or errors that are not rendered', () => {
        render(
            <FormField id="optional" label="Optional">
                {(controlProps) => <input {...controlProps} />}
            </FormField>,
        )

        expect(screen.getByRole('textbox', { name: 'Optional' })).not.toHaveAttribute(
            'aria-describedby',
        )
        expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    })

    it('removes a stale error association when validation succeeds', () => {
        const Field = ({ error }: { error?: string }) => (
            <FormField id="email" label="Email" description="Used for receipts." error={error}>
                {(controlProps) => <input {...controlProps} />}
            </FormField>
        )
        const { rerender } = render(<Field />)

        const input = screen.getByRole('textbox', { name: 'Email' })
        expect(input).toHaveAttribute('aria-describedby', 'email-description')

        rerender(<Field error="Enter a valid email address." />)
        expect(input).toHaveAttribute('aria-describedby', 'email-description email-error')
        expect(input).toHaveAttribute('aria-invalid', 'true')

        rerender(<Field />)
        expect(input).toHaveAttribute('aria-describedby', 'email-description')
        expect(input).toHaveAttribute('aria-invalid', 'false')
        expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    })

    it('forwards required and disabled state to native controls', () => {
        render(
            <FormField id="required-name" label="Name" required disabled>
                {(controlProps) => <input {...controlProps} />}
            </FormField>,
        )

        const input = screen.getByRole('textbox', { name: 'Name' })
        expect(input).toBeRequired()
        expect(input).toBeDisabled()
        expect(input).toHaveAttribute('aria-required', 'true')
        expect(screen.getByText('*')).toHaveAttribute('aria-hidden', 'true')
    })

    it('preserves caller-provided names and invalid states unless an error is present', () => {
        const { rerender } = render(
            <FormField
                id="custom-name"
                label="Visible label"
                aria-label="External name"
                aria-invalid="grammar"
            >
                {(controlProps) => <input {...controlProps} />}
            </FormField>,
        )

        let input = screen.getByRole('textbox', { name: 'External name' })
        expect(input).not.toHaveAttribute('aria-labelledby')
        expect(input).toHaveAttribute('aria-invalid', 'grammar')

        rerender(
            <FormField
                id="custom-name"
                label="Visible label"
                error="Correct the value."
                aria-label="External name"
                aria-invalid="false"
            >
                {(controlProps) => <input {...controlProps} />}
            </FormField>,
        )

        input = screen.getByRole('textbox', { name: 'External name' })
        expect(input).toHaveAttribute('aria-invalid', 'true')
    })

    it('provides label and validation associations to custom interactive controls', () => {
        render(
            <FormField id="category" label="Category" error="Choose a category.">
                {(controlProps) => (
                    <div
                        id={controlProps.id}
                        role="textbox"
                        tabIndex={0}
                        aria-labelledby={controlProps['aria-labelledby']}
                        aria-describedby={controlProps['aria-describedby']}
                        aria-invalid={controlProps['aria-invalid']}
                    >
                        Choose
                    </div>
                )}
            </FormField>,
        )

        const control = screen.getByRole('textbox', { name: 'Category' })
        expect(control).toHaveAttribute('aria-describedby', 'category-error')
        expect(control).toHaveAttribute('aria-invalid', 'true')
    })

    it('supports labels after checkbox controls', () => {
        render(
            <FormField id="notifications" label="Send notifications" labelPosition="after">
                {(controlProps) => <input {...controlProps} type="checkbox" />}
            </FormField>,
        )

        expect(screen.getByRole('checkbox', { name: 'Send notifications' })).toBeInTheDocument()
    })

    it('keeps associations independent for multiple fields', () => {
        render(
            <>
                <FormField id="first" label="First" description="First help.">
                    {(controlProps) => <input {...controlProps} />}
                </FormField>
                <FormField id="second" label="Second" error="Second error.">
                    {(controlProps) => <input {...controlProps} />}
                </FormField>
            </>,
        )

        expect(screen.getByRole('textbox', { name: 'First' })).toHaveAttribute(
            'aria-describedby',
            'first-description',
        )
        expect(screen.getByRole('textbox', { name: 'Second' })).toHaveAttribute(
            'aria-describedby',
            'second-error',
        )
    })
})
