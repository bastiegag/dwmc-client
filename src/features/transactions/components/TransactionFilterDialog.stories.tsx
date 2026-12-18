import { type ComponentProps, useState } from 'react'

import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, fn, userEvent, waitFor, within } from 'storybook/test'

import { Button } from '@/components/ui'

import type { Account } from '@/features/accounts/types'
import type { SectionWithCategories } from '@/features/categories/types'
import type { TransactionFilterValues } from '@/features/transactions/types/transaction.types'

import { addMonths, formatMonthLabel, MonthNavigator } from '@/shared/month'

import TransactionFilterDialog from './TransactionFilterDialog'

const accounts: Account[] = [
    {
        id: 'account-chequing',
        name: 'Household account',
        isSystem: true,
        currentBalance: 1200,
        goal: null,
        color: 'primary',
        icon: 'wallet',
        createdAt: '2026-10-01T00:00:00.000Z',
        updatedAt: '2026-10-01T00:00:00.000Z',
    },
]

const sections: SectionWithCategories[] = [
    {
        id: 'section-needs',
        name: 'Needs',
        color: 'destructive',
        isSystem: false,
        createdAt: '2026-10-01T00:00:00.000Z',
        updatedAt: '2026-10-01T00:00:00.000Z',
        categories: [
            {
                id: 'category-groceries',
                name: 'Groceries',
                icon: 'shopping-cart',
                sectionId: 'section-needs',
                isSystem: false,
                createdAt: '2026-10-01T00:00:00.000Z',
                updatedAt: '2026-10-01T00:00:00.000Z',
            },
        ],
    },
]

const ControlledDialog = (args: ComponentProps<typeof TransactionFilterDialog>) => {
    const [open, setOpen] = useState(true)
    const [filters, setFilters] = useState<TransactionFilterValues>(args.filters)

    return (
        <>
            <Button type="button" onClick={() => setOpen(true)}>
                Open filters
            </Button>
            <TransactionFilterDialog
                {...args}
                open={open}
                filters={filters}
                onOpenChange={setOpen}
                onApply={(nextFilters) => {
                    setFilters(nextFilters)
                    args.onApply(nextFilters)
                }}
            />
        </>
    )
}

const IntegratedMonthNavigator = (args: ComponentProps<typeof TransactionFilterDialog>) => {
    const [open, setOpen] = useState(false)
    const [month, setMonth] = useState('2026-11')
    const [filters, setFilters] = useState<TransactionFilterValues>(args.filters)

    return (
        <div className="w-full max-w-[420px]">
            <MonthNavigator
                label={formatMonthLabel(month, 'en-CA')}
                subtitle="23 transactions"
                onPreviousMonth={() => setMonth((current) => addMonths(current, -1))}
                onNextMonth={() => setMonth((current) => addMonths(current, 1))}
                onCenterClick={() => setOpen(true)}
                centerActionLabel="Open transaction filters"
            />
            <TransactionFilterDialog
                {...args}
                open={open}
                filters={filters}
                onOpenChange={setOpen}
                onApply={(nextFilters) => {
                    setFilters(nextFilters)
                    args.onApply(nextFilters)
                }}
            />
        </div>
    )
}

const meta = {
    title: 'Design System/Product/Transactions/Filters Dialog',
    component: TransactionFilterDialog,
    tags: ['autodocs'],
    args: {
        open: true,
        filters: { search: '' },
        accounts,
        sections,
        onOpenChange: fn(),
        onApply: fn(),
    },
    render: (args) => <ControlledDialog {...args} />,
} satisfies Meta<typeof TransactionFilterDialog>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}

export const ActiveFilters: Story = {
    args: {
        filters: {
            search: 'market',
            type: 'EXPENSE',
            accountId: 'account-chequing',
            categoryId: 'category-groceries',
        },
    },
}

export const ResetDraftFilters: Story = {
    args: { filters: { search: 'market', type: 'EXPENSE' } },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement.ownerDocument.body)
        await userEvent.click(canvas.getByRole('button', { name: 'Reset' }))
        await expect(canvas.getByLabelText('Search')).toHaveValue('')
    },
}

export const ApplyFilters: Story = {
    play: async ({ args, canvasElement }) => {
        const canvas = within(canvasElement.ownerDocument.body)
        await userEvent.click(canvas.getByRole('combobox', { name: 'Type' }))
        await userEvent.click(await canvas.findByRole('option', { name: 'Income' }))
        await userEvent.click(canvas.getByRole('button', { name: 'Apply' }))
        await expect(args.onApply).toHaveBeenCalledWith({ search: '', type: 'INCOME' })
    },
}

export const MonthNavigatorIntegration: Story = {
    args: { open: false },
    render: (args) => <IntegratedMonthNavigator {...args} />,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement.ownerDocument.body)
        await userEvent.click(
            canvas.getByRole('button', {
                name: 'Open transaction filters: November 2026',
            }),
        )
        const dialog = await canvas.findByRole('dialog', { name: 'Filters' })
        await waitFor(() => expect(dialog).toBeVisible())
    },
}

export const MobileViewport: Story = {
    parameters: { viewport: { defaultViewport: 'mobile1' } },
}

export const DarkTheme: Story = {
    decorators: [
        (Story) => (
            <div className="dark min-h-screen bg-background p-4">
                <Story />
            </div>
        ),
    ],
}
