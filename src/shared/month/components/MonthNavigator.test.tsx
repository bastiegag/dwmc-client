import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'

import { render, screen } from '@/test/utils/render'

import { MonthNavigator } from './MonthNavigator'

describe('MonthNavigator', () => {
    it('renders a month label and optional subtitle', () => {
        const { rerender } = render(
            <MonthNavigator label="November 2026" subtitle="23 transactions" />,
        )

        expect(screen.getByText('November 2026')).toBeInTheDocument()
        expect(screen.getByText('23 transactions')).toBeInTheDocument()

        rerender(<MonthNavigator label="November 2026" />)
        expect(screen.queryByText('23 transactions')).not.toBeInTheDocument()
        expect(screen.getByText('November 2026')).toBeInTheDocument()
        expect(screen.queryByRole('status', { name: '23 transactions' })).not.toBeInTheDocument()
    })

    it('shows a loading subtitle without exposing a stale subtitle', () => {
        render(
            <MonthNavigator label="November 2026" subtitle="23 transactions" isSubtitleLoading />,
        )

        expect(screen.getByText('Loading…')).toHaveAttribute('role', 'status')
        expect(screen.queryByText('23 transactions')).not.toBeInTheDocument()
    })

    it('does not render an empty subtitle container without a subtitle', () => {
        render(<MonthNavigator label="November 2026" />)

        const label = screen.getByText('November 2026')
        expect(label).toHaveAttribute('role', 'status')
        expect(label.parentElement).toHaveClass('min-h-10', 'min-w-0')
        expect(label.parentElement?.children).toHaveLength(1)
    })

    it('calls previous and next month callbacks', async () => {
        const user = userEvent.setup()
        const onPreviousMonth = vi.fn()
        const onNextMonth = vi.fn()
        render(
            <MonthNavigator
                label="November 2026"
                onPreviousMonth={onPreviousMonth}
                onNextMonth={onNextMonth}
            />,
        )

        await user.click(screen.getByRole('button', { name: 'Go to previous month' }))
        await user.click(screen.getByRole('button', { name: 'Go to next month' }))

        expect(onPreviousMonth).toHaveBeenCalledOnce()
        expect(onNextMonth).toHaveBeenCalledOnce()
    })

    it('offers the center action as a keyboard-accessible button', async () => {
        const user = userEvent.setup()
        const onCenterClick = vi.fn()
        render(
            <MonthNavigator
                label="November 2026"
                onCenterClick={onCenterClick}
                centerActionLabel="Open transaction filters"
                onPreviousMonth={vi.fn()}
                onNextMonth={vi.fn()}
            />,
        )

        const centerButton = screen.getByRole('button', {
            name: 'Open transaction filters: November 2026',
        })
        expect(centerButton.querySelector('button')).toBeNull()
        await user.tab()
        await user.tab()
        expect(centerButton).toHaveFocus()
        expect(centerButton).toHaveClass('focus-visible:ring-2')
        await user.keyboard('{Enter}')
        await user.keyboard(' ')

        expect(onCenterClick).toHaveBeenCalledTimes(2)
    })

    it('shows a compact indicator and includes its singular label once', async () => {
        const user = userEvent.setup()
        const onCenterClick = vi.fn()
        render(
            <MonthNavigator
                label="December 2026"
                onCenterClick={onCenterClick}
                centerActionLabel="Open transaction filters"
                centerActionIndicator={{ count: 1, accessibleLabel: '1 active filter' }}
            />,
        )

        const centerButton = screen.getByRole('button', {
            name: 'Open transaction filters: December 2026, 1 active filter',
        })
        const badge = centerButton.querySelector('[aria-hidden="true"]')
        expect(badge).toHaveTextContent('1')
        expect(badge).toHaveClass('bg-secondary')
        expect(centerButton).toHaveAccessibleName(
            'Open transaction filters: December 2026, 1 active filter',
        )

        await user.click(centerButton)
        expect(onCenterClick).toHaveBeenCalledOnce()
    })

    it('hides a zero indicator without changing the center action label', () => {
        render(
            <MonthNavigator
                label="December 2026"
                onCenterClick={vi.fn()}
                centerActionLabel="Open transaction filters"
                centerActionIndicator={{ count: 0, accessibleLabel: '0 active filters' }}
            />,
        )

        expect(
            screen.getByRole('button', {
                name: 'Open transaction filters: December 2026',
            }),
        ).toBeInTheDocument()
        expect(screen.queryByText('0', { exact: true })).not.toBeInTheDocument()
    })

    it('keeps the label non-interactive when month selection is unavailable', () => {
        render(<MonthNavigator label="November 2026" />)

        expect(
            screen.queryByRole('button', { name: /open month options/i }),
        ).not.toBeInTheDocument()
        expect(screen.getByRole('button', { name: 'Go to previous month' })).toBeDisabled()
        expect(screen.getByRole('button', { name: 'Go to next month' })).toBeDisabled()
    })

    it('disables explicitly unavailable navigation controls', () => {
        render(
            <MonthNavigator
                label="November 2026"
                onPreviousMonth={vi.fn()}
                onNextMonth={vi.fn()}
                previousMonthDisabled
            />,
        )

        expect(screen.getByRole('button', { name: 'Go to previous month' })).toBeDisabled()
        expect(screen.getByRole('button', { name: 'Go to next month' })).toBeEnabled()
    })
})
