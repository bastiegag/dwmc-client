import { useState } from 'react'

import type { Meta, StoryObj } from '@storybook/react-vite'

import { AccountSelectionField } from '@/components/form/AccountSelectionField'
import { CategorySelectionField } from '@/components/form/CategorySelectionField'
import { Button, Input } from '@/components/ui'

import type { Account } from '@/features/accounts/types/account.types'
import type { SectionWithCategories } from '@/features/categories/types/section.types'

import { FormDrawer } from './FormDrawer'
import { SelectionDrawer } from './SelectionDrawer'

const accounts: Account[] = [
    {
        id: 'checking',
        name: 'Household account',
        isSystem: true,
        currentBalance: 1250,
        goal: null,
        color: 'primary',
        icon: 'wallet',
        createdAt: '2026-01-01T00:00:00.000Z',
        updatedAt: '2026-01-01T00:00:00.000Z',
    },
    {
        id: 'savings',
        name: 'Emergency savings',
        isSystem: false,
        currentBalance: 2400,
        goal: 5000,
        color: 'success',
        icon: 'piggy-bank',
        createdAt: '2026-01-01T00:00:00.000Z',
        updatedAt: '2026-01-01T00:00:00.000Z',
    },
]

const sections: SectionWithCategories[] = [
    {
        id: 'everyday',
        name: 'Everyday',
        color: 'secondary',
        isSystem: false,
        createdAt: '2026-01-01T00:00:00.000Z',
        updatedAt: '2026-01-01T00:00:00.000Z',
        categories: [
            {
                id: 'groceries',
                name: 'Groceries',
                icon: 'shopping-cart',
                sectionId: 'everyday',
                isSystem: false,
                createdAt: '2026-01-01T00:00:00.000Z',
                updatedAt: '2026-01-01T00:00:00.000Z',
            },
            {
                id: 'dining',
                name: 'Dining',
                icon: 'utensils',
                sectionId: 'everyday',
                isSystem: false,
                createdAt: '2026-01-01T00:00:00.000Z',
                updatedAt: '2026-01-01T00:00:00.000Z',
            },
        ],
    },
]

const meta = {
    title: 'Design System/Primitives/Overlays/Selection Drawer',
    component: SelectionDrawer,
    tags: ['autodocs'],
    args: {
        open: false,
        onOpenChange: () => undefined,
        title: 'Select option',
        trigger: <Button>Choose an option</Button>,
        children: <p>Select an option from the drawer.</p>,
    },
    parameters: {
        docs: {
            description: {
                component:
                    'SelectionDrawer is a controlled nested drawer for mobile form selectors. Keep the parent form mounted while it is open; use the existing Select or Popover on desktop.',
            },
        },
    },
} satisfies Meta<typeof SelectionDrawer>

export default meta
type Story = StoryObj<typeof meta>

const NestedSelectionExample = () => {
    const [parentOpen, setParentOpen] = useState(true)
    const [selectionOpen, setSelectionOpen] = useState(false)
    const [search, setSearch] = useState('')
    const [selected, setSelected] = useState('Groceries')
    const options = ['Groceries', 'Dining', 'Transit'].filter((option) =>
        option.toLowerCase().includes(search.trim().toLowerCase()),
    )

    return (
        <FormDrawer
            open={parentOpen}
            onOpenChange={setParentOpen}
            title="New transaction"
            description="The draft stays mounted while you choose a category."
        >
            <div className="space-y-4 p-4">
                <Input aria-label="Transaction note" defaultValue="Keep this draft" />
                <SelectionDrawer
                    open={selectionOpen}
                    onOpenChange={setSelectionOpen}
                    title="Select category"
                    trigger={<Button variant="outlined">Category: {selected}</Button>}
                    search={{
                        label: 'Search categories',
                        value: search,
                        onChange: setSearch,
                    }}
                    footer={<Button onClick={() => setSelectionOpen(false)}>Done</Button>}
                >
                    <div className="space-y-2">
                        {options.map((option) => (
                            <Button
                                key={option}
                                variant={option === selected ? 'contained' : 'outlined'}
                                className="w-full justify-start"
                                onClick={() => {
                                    setSelected(option)
                                    setSelectionOpen(false)
                                    setSearch('')
                                }}
                            >
                                {option}
                            </Button>
                        ))}
                        {options.length === 0 ? (
                            <p className="py-8 text-center text-sm text-muted-foreground">
                                No categories match your search.
                            </p>
                        ) : null}
                    </div>
                </SelectionDrawer>
            </div>
        </FormDrawer>
    )
}

const NestedFinanceForm = () => {
    const [parentOpen, setParentOpen] = useState(true)
    const [accountId, setAccountId] = useState<string | null>('checking')
    const [categoryId, setCategoryId] = useState<string | null>('groceries')

    return (
        <FormDrawer
            open={parentOpen}
            onOpenChange={setParentOpen}
            title="New transaction"
            description="Choose an account or category without losing this draft."
            fullScreen
        >
            <div className="space-y-4 overflow-y-auto p-4">
                <AccountSelectionField
                    id="transaction-account"
                    label="Account"
                    accounts={accounts}
                    value={accountId}
                    onValueChange={setAccountId}
                />
                <CategorySelectionField
                    id="transaction-category"
                    label="Category"
                    sections={sections}
                    value={categoryId}
                    onValueChange={setCategoryId}
                />
                <Input aria-label="Transaction note" defaultValue="Keep this draft" />
            </div>
        </FormDrawer>
    )
}

export const NestedMobileForm: Story = {
    render: () => <NestedSelectionExample />,
    parameters: { viewport: { defaultViewport: 'smallMobile' } },
}

export const NestedFormWithAccountAndCategory: Story = {
    render: () => <NestedFinanceForm />,
    parameters: { viewport: { defaultViewport: 'smallMobile' } },
}

export const DarkTheme: Story = {
    render: () => <NestedSelectionExample />,
    parameters: { viewport: { defaultViewport: 'smallMobile' } },
    decorators: [
        (Story) => (
            <div className="dark min-h-screen bg-background p-4">
                <Story />
            </div>
        ),
    ],
}
