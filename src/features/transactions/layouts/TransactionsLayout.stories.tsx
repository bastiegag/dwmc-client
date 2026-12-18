import { useState } from 'react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'

import type { Meta, StoryObj } from '@storybook/react-vite'

import { accountQueryKeys } from '@/features/accounts/hooks/use-accounts'
import { authSessionQueryKey } from '@/features/auth/hooks'
import { sectionQueryKeys } from '@/features/categories/hooks/use-sections'
import { transactionQueryKeys } from '@/features/transactions/hooks/use-transactions'
import type { Transaction } from '@/features/transactions/types/transaction.types'
import {
    toTransactionOverviewRequestParams,
    toTransactionRequestParams,
} from '@/features/transactions/utils/transaction-url-state'

import { PrimaryActionProvider } from '@/shared/primary-action'
import { createTransactionOverview } from '@/test/fixtures/domain'

import { TransactionsOverviewPage } from '../pages/TransactionsOverviewPage'
import { TransactionsPage } from '../pages/TransactionsPage'
import { TransactionsLayout } from './TransactionsLayout'

const storyTransaction: Transaction = {
    id: 'story-transaction',
    type: 'EXPENSE',
    amount: 24.5,
    date: '2026-11-18',
    merchant: 'Neighborhood Market',
    note: null,
    accountId: 'story-account',
    fromAccountId: null,
    toAccountId: null,
    categoryId: null,
    createdAt: '2026-11-18T12:00:00.000Z',
    updatedAt: '2026-11-18T12:00:00.000Z',
    account: {
        id: 'story-account',
        name: 'Everyday account',
        isSystem: false,
        color: 'blue',
        icon: 'wallet',
    },
}

const emptyOverview = createTransactionOverview({
    totals: {
        incomeTotal: 0,
        expenseTotal: 0,
        transferTotal: 0,
        netTotal: 0,
        transactionCount: 0,
    },
    counts: { income: 0, expense: 0, transfer: 0 },
    dailyCashFlow: Array.from({ length: 30 }, (_, index) => ({
        date: `2026-11-${String(index + 1).padStart(2, '0')}`,
        incomeTotal: 0,
        expenseTotal: 0,
        transferTotal: 0,
        netTotal: 0,
    })),
    expenseBreakdown: [],
})

const transferOnlyOverview = createTransactionOverview({
    totals: {
        incomeTotal: 0,
        expenseTotal: 0,
        transferTotal: 300,
        netTotal: 0,
        transactionCount: 2,
    },
    counts: { income: 0, expense: 0, transfer: 2 },
    dailyCashFlow: Array.from({ length: 30 }, (_, index) => ({
        date: `2026-11-${String(index + 1).padStart(2, '0')}`,
        incomeTotal: 0,
        expenseTotal: 0,
        transferTotal: index === 14 ? 300 : 0,
        netTotal: 0,
    })),
    expenseBreakdown: [],
})

const createStoryQueryClient = (overviewData = createTransactionOverview()) => {
    const queryClient = new QueryClient({
        defaultOptions: {
            queries: { retry: false, staleTime: Infinity, refetchOnWindowFocus: false },
            mutations: { retry: false },
        },
    })
    const month = '2026-11'
    const filters = { search: '' }
    const response = {
        data: [storyTransaction],
        meta: { page: 1, pageSize: 25, total: 1, totalPages: 1 },
    }

    queryClient.setQueryData(authSessionQueryKey, null)
    queryClient.setQueryData(accountQueryKeys.list(), [])
    queryClient.setQueryData(sectionQueryKeys.list({ includeCategories: true }), [])
    queryClient.setQueryData(
        transactionQueryKeys.list({
            ...toTransactionRequestParams(month, filters, 1),
            pageSize: 1,
        }),
        response,
    )
    queryClient.setQueryData(
        transactionQueryKeys.list(toTransactionRequestParams(month, filters, 1)),
        response,
    )
    queryClient.setQueryData(
        transactionQueryKeys.overview(toTransactionOverviewRequestParams(month, filters)),
        overviewData,
    )

    return queryClient
}

const LayoutStory = ({
    initialEntry,
    overviewData,
}: {
    initialEntry: string
    overviewData?: ReturnType<typeof createTransactionOverview>
}) => {
    const [queryClient] = useState(() => createStoryQueryClient(overviewData))

    return (
        <QueryClientProvider client={queryClient}>
            <PrimaryActionProvider>
                <MemoryRouter initialEntries={[initialEntry]}>
                    <Routes>
                        <Route path="/transactions" element={<TransactionsLayout />}>
                            <Route index element={<TransactionsOverviewPage />} />
                            <Route path="list" element={<TransactionsPage />} />
                        </Route>
                    </Routes>
                </MemoryRouter>
            </PrimaryActionProvider>
        </QueryClientProvider>
    )
}

const meta = {
    title: 'Design System/Product/Transactions/Transactions Layout',
    component: TransactionsLayout,
    parameters: {
        layout: 'fullscreen',
        docs: {
            description: {
                component:
                    'Product-level composition for Transactions Overview and History. Stories seed a QueryClient with deterministic data and demonstrate shared month/filter state, navigation, and transaction actions without a live API.',
            },
        },
    },
    render: () => <LayoutStory initialEntry="/transactions?month=2026-11" />,
} satisfies Meta<typeof TransactionsLayout>

export default meta
type Story = StoryObj<typeof meta>

export const Overview: Story = {}

export const History: Story = {
    render: () => <LayoutStory initialEntry="/transactions/list?month=2026-11" />,
}

export const FilterDialog: Story = {
    render: () => <LayoutStory initialEntry="/transactions?month=2026-11" />,
    play: async ({ canvas, userEvent }) => {
        await userEvent.click(
            canvas.getByRole('button', {
                name: 'Open transaction filters: November 2026',
            }),
        )
    },
}

export const Mobile: Story = {
    parameters: { viewport: { defaultViewport: 'smallMobile' } },
}

export const DarkTheme: Story = {
    decorators: [
        (StoryComponent) => (
            <div className="dark min-h-screen bg-background text-foreground">
                <StoryComponent />
            </div>
        ),
    ],
}

export const EmptyMonth: Story = {
    render: () => (
        <LayoutStory initialEntry="/transactions?month=2026-11" overviewData={emptyOverview} />
    ),
}

export const TransferOnly: Story = {
    render: () => (
        <LayoutStory
            initialEntry="/transactions?month=2026-11"
            overviewData={transferOnlyOverview}
        />
    ),
}

export const NegativeNetAndFallbackCategory: Story = {
    render: () => {
        const defaultData = createTransactionOverview()
        const overviewData = createTransactionOverview({
            totals: {
                incomeTotal: 1_000,
                expenseTotal: 2_500,
                transferTotal: 75,
                netTotal: -1_500,
                transactionCount: 5,
            },
            counts: { income: 1, expense: 3, transfer: 1 },
            dailyCashFlow: defaultData.dailyCashFlow.map((day, index) => ({
                ...day,
                incomeTotal: index === 4 ? 1_000 : 0,
                expenseTotal: index === 12 ? 2_500 : 0,
                transferTotal: index === 20 ? 75 : 0,
                netTotal: index === 4 ? 1_000 : index === 12 ? -2_500 : 0,
            })),
            expenseBreakdown: [
                {
                    categoryId: null,
                    name: null,
                    icon: null,
                    section: null,
                    total: 2_500,
                    transactionCount: 3,
                    percentage: 100,
                },
            ],
        })

        return (
            <LayoutStory initialEntry="/transactions?month=2026-11" overviewData={overviewData} />
        )
    },
}
