import { describe, expect, it } from 'vitest'

import { createAccount } from '@/test/fixtures/domain'
import { render, screen } from '@/test/utils/render'

import { DashboardSavingsGoalsCard } from './DashboardSavingsGoalsCard'

describe('DashboardSavingsGoalsCard', () => {
    it('shows actual progress for partial, negative, complete, and exceeded goals', () => {
        render(
            <DashboardSavingsGoalsCard
                accounts={[
                    createAccount({
                        id: 'partial',
                        name: 'Travel',
                        currentBalance: 250,
                        goal: 1000,
                    }),
                    createAccount({
                        id: 'negative',
                        name: 'Home repairs',
                        currentBalance: -50,
                        goal: 100,
                        color: 'destructive',
                    }),
                    createAccount({
                        id: 'complete',
                        name: 'Emergency fund',
                        currentBalance: 500,
                        goal: 500,
                    }),
                    createAccount({
                        id: 'exceeded',
                        name: 'Long-term savings',
                        currentBalance: 1200,
                        goal: 1000,
                    }),
                    createAccount({ id: 'no-goal', name: 'Daily spending', goal: null }),
                    createAccount({ id: 'zero-goal', name: 'Invalid goal', goal: 0 }),
                ]}
                isLoading={false}
                isError={false}
            />,
            { initialEntries: ['/dashboard'] },
        )

        expect(screen.getByText('25%')).toBeInTheDocument()
        expect(screen.getByText('-50%')).toBeInTheDocument()
        expect(screen.getByText('100%')).toBeInTheDocument()
        expect(screen.getByText('120%')).toBeInTheDocument()
        expect(screen.getByText('Goal complete')).toBeInTheDocument()
        expect(screen.getByText('Goal exceeded')).toBeInTheDocument()
        expect(screen.queryByText('Daily spending')).not.toBeInTheDocument()
        expect(screen.queryByText('Invalid goal')).not.toBeInTheDocument()
        expect(
            screen.getByRole('progressbar', {
                name: 'Savings goal progress for Long-term savings',
            }),
        ).toHaveAttribute('aria-valuenow', '100')
        expect(
            screen.getByRole('progressbar', {
                name: 'Savings goal progress for Long-term savings',
            }),
        ).toHaveAttribute(
            'aria-valuetext',
            '120% of savings goal. Goal exceeded. Visual progress is capped at 100%.',
        )
        expect(screen.getByText(/-50,00/)).toBeInTheDocument()
    })

    it('shows where to configure a goal when none are eligible', async () => {
        render(
            <DashboardSavingsGoalsCard
                accounts={[createAccount({ goal: null }), createAccount({ id: 'zero', goal: 0 })]}
                isLoading={false}
                isError={false}
            />,
            { initialEntries: ['/dashboard'] },
        )

        expect(
            screen.getByRole('heading', { name: 'No savings goals configured' }),
        ).toBeInTheDocument()
        expect(screen.getByRole('link', { name: 'Configure goals in Accounts' })).toHaveAttribute(
            'href',
            '/accounts',
        )
    })

    it('does not present a missing account response as an empty goal list', () => {
        render(<DashboardSavingsGoalsCard accounts={undefined} isLoading={false} isError />, {
            initialEntries: ['/dashboard'],
        })

        expect(
            screen.getByText('Savings goals are unavailable until account data can be loaded.'),
        ).toBeInTheDocument()
        expect(
            screen.queryByRole('heading', { name: 'No savings goals configured' }),
        ).not.toBeInTheDocument()
    })
})
