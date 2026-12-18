import {
    fireEvent,
    screen,
    waitFor,
    waitForElementToBeRemoved,
    within,
} from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { BudgetRouteHarness } from '@/features/budgets/test-utils/BudgetRouteHarness'
import { renderBudgetRoutes as render } from '@/features/budgets/test-utils/render-budget-routes'

import { formatMonthLabel, useSelectedMonth } from '@/shared/month'
import { PrimaryActionButton } from '@/shared/primary-action'
import {
    createBudget,
    createBudgetSection,
    createCategory,
    createSectionWithCategories,
} from '@/test/fixtures/domain'
import { server } from '@/test/mocks/server'
import { MonthLocationProbe } from '@/test/utils/render'

const SetSelectedMonth = ({ month }: { month: string }) => {
    const { setMonth } = useSelectedMonth()
    return (
        <button type="button" data-testid="set-selected-month" onClick={() => setMonth(month)}>
            Set selected month
        </button>
    )
}

describe('BudgetPlanPage', () => {
    beforeEach(() => {
        vi.stubEnv('VITE_API_URL', 'http://localhost:8787')
    })

    it('shows budgets when data is present', async () => {
        render(<BudgetRouteHarness />, { initialEntries: ['/budgets?month=2026-08'] })

        await waitForElementToBeRemoved(() => screen.queryByText(/loading budgets/i))

        expect(screen.getByText(/groceries/i)).toBeInTheDocument()
        expect(screen.getAllByText(/total planned/i)[0]).toBeInTheDocument()
    })

    it('keeps budget responses visible when budget section metadata cannot be loaded', async () => {
        const budget = createBudget({
            budgetSectionId: 'unavailable-section',
            budgetSection: {
                id: 'unavailable-section',
                name: 'Saved section',
                month: '2026-06',
            },
        })
        server.use(
            http.get('http://localhost:8787/budgets*', () => HttpResponse.json({ data: [budget] })),
            http.get('http://localhost:8787/budget-sections*', () =>
                HttpResponse.json(
                    { error: { message: 'Budget sections unavailable' } },
                    { status: 500 },
                ),
            ),
        )

        render(<BudgetRouteHarness />, { initialEntries: ['/budgets?month=2026-06'] })

        expect(await screen.findByRole('region', { name: 'Saved section' })).toBeInTheDocument()
        expect(screen.getByRole('button', { name: /Groceries/ })).toBeInTheDocument()
        expect(await screen.findByText('Could not load budget sections')).toBeInTheDocument()
        expect(screen.queryByText('No budgets to show')).not.toBeInTheDocument()
    })

    it('creates a persisted section and adds a category from another category section', async () => {
        const user = userEvent.setup()
        const sectionRecords = [] as ReturnType<typeof createBudgetSection>[]
        const budgets: ReturnType<typeof createBudget>[] = []
        const createSectionPayloads: Array<Record<string, unknown>> = []
        const createBudgetPayloads: Array<Record<string, unknown>> = []
        server.use(
            http.get('http://localhost:8787/budgets*', () => HttpResponse.json({ data: budgets })),
            http.get('http://localhost:8787/budget-sections*', ({ request }) => {
                const month = new URL(request.url).searchParams.get('month')
                return HttpResponse.json({
                    data: sectionRecords.filter((section) => section.month === month),
                    nextCursor: null,
                })
            }),
            http.post('http://localhost:8787/budget-sections', async ({ request }) => {
                const payload = (await request.json()) as Record<string, unknown>
                createSectionPayloads.push(payload)
                const created = createBudgetSection({
                    id: 'budget-section-bills',
                    name: String(payload.name),
                    month: String(payload.month),
                })
                sectionRecords.push(created)
                return HttpResponse.json({ data: created }, { status: 201 })
            }),
            http.post('http://localhost:8787/budgets', async ({ request }) => {
                const payload = (await request.json()) as Record<string, unknown>
                createBudgetPayloads.push(payload)
                const created = createBudget({
                    id: 'budget-bills-groceries',
                    budgetSectionId: String(payload.budgetSectionId),
                    budgetSection: {
                        id: String(payload.budgetSectionId),
                        name: 'Bills',
                        month: String(payload.month),
                    },
                    month: String(payload.month),
                    amount: Number(payload.amount),
                    spent: 0,
                    remaining: Number(payload.amount),
                    progress: 0,
                    isOverBudget: false,
                })
                budgets.push(created)
                return HttpResponse.json({ data: created }, { status: 201 })
            }),
            http.get('http://localhost:8787/sections*', () =>
                HttpResponse.json({
                    data: [createSectionWithCategories([createCategory()])],
                }),
            ),
        )

        render(<BudgetRouteHarness />, { initialEntries: ['/budgets?month=2026-06'] })
        await user.click(await screen.findByRole('button', { name: 'Add section' }))
        await user.type(screen.getByRole('textbox', { name: 'Section name' }), 'Bills')
        await user.click(screen.getByRole('button', { name: 'Create section' }))

        const sectionCard = await screen.findByRole('region', { name: 'Bills' })
        expect(createSectionPayloads).toEqual([{ name: 'Bills', month: '2026-06' }])

        await user.click(
            within(sectionCard).getByRole('button', { name: 'Add category to Bills budget' }),
        )
        const categoryField = screen.getByRole('combobox', { name: 'Category' })
        await waitFor(() => expect(categoryField).toBeEnabled())
        await user.click(categoryField)
        await user.click(await screen.findByRole('option', { name: 'Groceries' }))
        await user.clear(screen.getByLabelText(/Amount/))
        await user.type(screen.getByLabelText(/Amount/), '75.50')
        await user.click(screen.getByRole('button', { name: 'Create budget' }))

        await waitFor(() => {
            expect(createBudgetPayloads).toEqual([
                {
                    categoryId: 'cat-1',
                    budgetSectionId: 'budget-section-bills',
                    month: '2026-06',
                    amount: 75.5,
                },
            ])
        })
    })

    it('keeps the selected month captured while creating a budget section', async () => {
        const user = userEvent.setup()
        const payloads: Array<Record<string, unknown>> = []
        server.use(
            http.get('http://localhost:8787/budgets*', () => HttpResponse.json({ data: [] })),
            http.get('http://localhost:8787/budget-sections*', () =>
                HttpResponse.json({ data: [], nextCursor: null }),
            ),
            http.post('http://localhost:8787/budget-sections', async ({ request }) => {
                payloads.push((await request.json()) as Record<string, unknown>)
                return HttpResponse.json(
                    {
                        data: createBudgetSection({
                            id: 'budget-section-captured',
                            name: 'Saved',
                            month: '2026-05',
                        }),
                    },
                    { status: 201 },
                )
            }),
        )

        render(
            <>
                <MonthLocationProbe />
                <SetSelectedMonth month="2026-06" />
                <BudgetRouteHarness />
            </>,
            { initialEntries: ['/budgets?month=2026-05'] },
        )

        await user.click(await screen.findByRole('button', { name: 'Add section' }))
        await user.type(screen.getByRole('textbox', { name: 'Section name' }), 'Saved')
        expect(screen.getByText('Budget month').parentElement).toHaveTextContent(
            formatMonthLabel('2026-05'),
        )

        fireEvent.click(screen.getByTestId('set-selected-month'))
        expect(screen.getByTestId('location-probe')).toHaveTextContent('/budgets?month=2026-06')
        expect(screen.getByText('Budget month').parentElement).toHaveTextContent(
            formatMonthLabel('2026-05'),
        )

        await user.click(screen.getByRole('button', { name: 'Create section' }))
        await waitFor(() => {
            expect(payloads).toEqual([{ name: 'Saved', month: '2026-05' }])
        })
    })

    it('reports duplicate section names without closing the form', async () => {
        const user = userEvent.setup()
        server.use(
            http.get('http://localhost:8787/budgets*', () => HttpResponse.json({ data: [] })),
            http.get('http://localhost:8787/budget-sections*', () =>
                HttpResponse.json({ data: [], nextCursor: null }),
            ),
            http.post('http://localhost:8787/budget-sections', () =>
                HttpResponse.json(
                    { error: { message: 'A budget section with this name already exists.' } },
                    { status: 409 },
                ),
            ),
        )

        render(<BudgetRouteHarness />, { initialEntries: ['/budgets?month=2026-06'] })
        await user.click(await screen.findByRole('button', { name: 'Add section' }))
        await user.type(screen.getByRole('textbox', { name: 'Section name' }), 'Household')
        await user.click(screen.getByRole('button', { name: 'Create section' }))

        expect(await screen.findByRole('alert')).toHaveTextContent(
            'A budget section with this name already exists.',
        )
        expect(screen.getByRole('dialog', { name: 'Add budget section' })).toBeInTheDocument()
    })

    it('renames a budget section without exposing deletion while budgets remain', async () => {
        const user = userEvent.setup()
        const section = createBudgetSection({
            id: 'budget-section-existing',
            name: 'Existing expenses',
            month: '2026-06',
        })
        const existingBudget = createBudget({
            id: 'existing-budget',
            budgetSectionId: section.id,
            budgetSection: { id: section.id, name: section.name, month: section.month },
        })
        let currentSection = section
        server.use(
            http.get('http://localhost:8787/budgets*', () =>
                HttpResponse.json({ data: [existingBudget] }),
            ),
            http.get('http://localhost:8787/budget-sections*', () =>
                HttpResponse.json({ data: [currentSection], nextCursor: null }),
            ),
            http.patch('http://localhost:8787/budget-sections/:id', async ({ request }) => {
                const body = (await request.json()) as { name: string }
                currentSection = { ...currentSection, name: body.name }
                return HttpResponse.json({ data: currentSection })
            }),
        )

        render(<BudgetRouteHarness />, { initialEntries: ['/budgets?month=2026-06'] })
        const oldCard = await screen.findByRole('region', { name: 'Existing expenses' })
        await user.click(
            within(oldCard).getByRole('button', {
                name: 'Edit Existing expenses budget section',
            }),
        )
        const name = screen.getByRole('textbox', { name: 'Section name' })
        await user.clear(name)
        await user.type(name, 'Old expenses')
        await user.click(screen.getByRole('button', { name: 'Save section' }))

        const renamedCard = await screen.findByRole('region', { name: 'Old expenses' })
        await user.click(
            within(renamedCard).getByRole('button', {
                name: 'Edit Old expenses budget section',
            }),
        )
        expect(screen.queryByRole('button', { name: 'Delete section' })).not.toBeInTheDocument()
        await user.click(screen.getByRole('button', { name: 'Cancel' }))
        expect(screen.getByRole('region', { name: 'Old expenses' })).toBeInTheDocument()
    })

    it('keeps entered values after a failed create and closes after a successful retry', async () => {
        const user = userEvent.setup()
        const payloads: Array<Record<string, unknown>> = []
        let requestCount = 0
        server.use(
            http.get('http://localhost:8787/budgets*', () => HttpResponse.json({ data: [] })),
            http.post('http://localhost:8787/budgets', async ({ request }) => {
                requestCount += 1
                payloads.push((await request.json()) as Record<string, unknown>)
                if (requestCount === 1) {
                    return HttpResponse.json(
                        {
                            error: {
                                message: 'A budget already exists for this category and month.',
                            },
                        },
                        { status: 409 },
                    )
                }
                return HttpResponse.json(
                    {
                        data: createBudget({
                            month: '2026-06',
                            amount: 125.25,
                            spent: 0,
                            remaining: 125.25,
                            progress: 0,
                            isOverBudget: false,
                        }),
                    },
                    { status: 201 },
                )
            }),
        )

        render(
            <>
                <BudgetRouteHarness />
                <PrimaryActionButton />
            </>,
            { initialEntries: ['/budgets?month=2026-06'] },
        )

        await user.click(
            await screen.findByRole('button', { name: 'Add category to Household budget' }),
        )
        const category = screen.getByRole('combobox', { name: 'Category' })
        await waitFor(() => expect(category).toBeEnabled())
        await user.click(category)
        await user.click(await screen.findByRole('option', { name: 'Groceries' }))

        const amount = screen.getByLabelText<HTMLInputElement>(/Amount/)
        await user.clear(amount)
        await user.type(amount, '125.25')
        await user.click(screen.getByRole('button', { name: 'Create budget' }))

        expect(await screen.findByRole('alert')).toHaveTextContent(
            'A budget already exists for this category and month.',
        )
        expect(screen.getByRole('dialog', { name: 'New Budget — Household' })).toBeInTheDocument()
        expect(screen.getByRole('combobox', { name: 'Category' })).toHaveTextContent('Groceries')
        expect(amount.value).toContain('125,25')

        await user.click(screen.getByRole('button', { name: 'Create budget' }))
        await waitFor(() => {
            expect(
                screen.queryByRole('dialog', { name: 'New Budget — Household' }),
            ).not.toBeInTheDocument()
        })
        expect(payloads).toEqual([
            {
                categoryId: 'cat-1',
                budgetSectionId: 'budget-section-1',
                month: '2026-06',
                amount: 125.25,
            },
            {
                categoryId: 'cat-1',
                budgetSectionId: 'budget-section-1',
                month: '2026-06',
                amount: 125.25,
            },
        ])
    })

    it('keeps delete failures inside the edit drawer confirmation', async () => {
        const user = userEvent.setup()
        server.use(
            http.get('http://localhost:8787/budgets*', () =>
                HttpResponse.json({ data: [createBudget()] }),
            ),
            http.delete('http://localhost:8787/budgets/budget-1', () =>
                HttpResponse.json({ error: { message: 'Delete denied' } }, { status: 500 }),
            ),
        )

        render(<BudgetRouteHarness />)

        await user.click(await screen.findByRole('button', { name: /Groceries/ }))
        await user.click(screen.getByRole('button', { name: 'Delete budget' }))
        const dialog = screen.getByRole('alertdialog')
        await user.click(screen.getByRole('button', { name: 'Delete budget' }))

        expect(await within(dialog).findByRole('alert')).toHaveTextContent('Delete denied')
        expect(screen.getByRole('alertdialog')).toBeInTheDocument()
        expect(screen.queryByText('Delete failed')).not.toBeInTheDocument()
    })

    it('allows categories from unrelated category sections and uses the selected budget section', async () => {
        const user = userEvent.setup()
        const foodBudget = createBudget()
        const payloads: Array<Record<string, unknown>> = []
        const transportSection = createSectionWithCategories(
            [
                createCategory({
                    id: 'category-transit',
                    name: 'Transit',
                    sectionId: 'section-transport',
                }),
            ],
            { id: 'section-transport', name: 'Transport' },
        )
        server.use(
            http.get('http://localhost:8787/budgets*', () =>
                HttpResponse.json({ data: [foodBudget] }),
            ),
            http.get('http://localhost:8787/sections*', () =>
                HttpResponse.json({
                    data: [
                        {
                            ...foodBudget.category.section,
                            id: foodBudget.category.section.id,
                            categories: [createCategory({ id: foodBudget.category.id })],
                        },
                        transportSection,
                    ],
                }),
            ),
            http.post('http://localhost:8787/budgets', async ({ request }) => {
                payloads.push((await request.json()) as Record<string, unknown>)
                return HttpResponse.json(
                    { data: createBudget({ id: 'budget-transit', month: '2026-06' }) },
                    { status: 201 },
                )
            }),
        )

        render(
            <>
                <BudgetRouteHarness />
                <PrimaryActionButton />
            </>,
            { initialEntries: ['/budgets?month=2026-06'] },
        )

        const addButton = await screen.findByRole('button', {
            name: 'Add category to Household budget',
        })
        await user.click(addButton)
        const categoryField = screen.getByRole('combobox', { name: 'Category' })
        await waitFor(() => expect(categoryField).toBeEnabled())
        await user.click(categoryField)
        await user.click(await screen.findByRole('option', { name: 'Transit' }))
        expect(screen.queryByRole('option', { name: 'Groceries' })).not.toBeInTheDocument()

        const amount = screen.getByLabelText<HTMLInputElement>(/Amount/)
        await user.clear(amount)
        await user.type(amount, '40')
        await user.click(screen.getByRole('button', { name: 'Create budget' }))

        await waitFor(() => {
            expect(payloads).toEqual([
                {
                    categoryId: 'category-transit',
                    budgetSectionId: 'budget-section-1',
                    month: '2026-06',
                    amount: 40,
                },
            ])
        })
    })

    it('keeps the creation month captured when the global month changes', async () => {
        const user = userEvent.setup()
        const payloads: Array<Record<string, unknown>> = []
        server.use(
            http.get('http://localhost:8787/budgets*', () => HttpResponse.json({ data: [] })),
            http.post('http://localhost:8787/budgets', async ({ request }) => {
                payloads.push((await request.json()) as Record<string, unknown>)
                return HttpResponse.json(
                    { data: createBudget({ month: '2026-05', amount: 125 }) },
                    { status: 201 },
                )
            }),
        )

        render(
            <>
                <MonthLocationProbe />
                <SetSelectedMonth month="2026-06" />
                <BudgetRouteHarness />
                <PrimaryActionButton />
            </>,
            { initialEntries: ['/budgets?month=2026-05'] },
        )

        await user.click(
            await screen.findByRole('button', { name: 'Add category to Household budget' }),
        )
        const categoryField = screen.getByRole('combobox', { name: 'Category' })
        await waitFor(() => expect(categoryField).toBeEnabled())

        expect(screen.queryByText('Budget month')).not.toBeInTheDocument()
        fireEvent.click(screen.getByTestId('set-selected-month'))
        expect(screen.getByTestId('location-probe')).toHaveTextContent('/budgets?month=2026-06')
        expect(screen.queryByText('Budget month')).not.toBeInTheDocument()

        await user.click(categoryField)
        await user.click(await screen.findByRole('option', { name: 'Groceries' }))
        const amount = screen.getByLabelText<HTMLInputElement>(/Amount/)
        await user.clear(amount)
        await user.type(amount, '125')
        await user.click(screen.getByRole('button', { name: 'Create budget' }))

        await waitFor(() => {
            expect(payloads).toEqual([
                {
                    categoryId: 'cat-1',
                    budgetSectionId: 'budget-section-1',
                    month: '2026-05',
                    amount: 125,
                },
            ])
        })
    })

    it('preserves the edited budget month and omits it from the patch payload', async () => {
        const user = userEvent.setup()
        const originalBudget = createBudget({
            month: '2026-05',
            budgetSection: {
                id: 'budget-section-1',
                name: 'Household',
                month: '2026-05',
            },
            amount: 100,
            spent: 0,
            remaining: 100,
            progress: 0,
            isOverBudget: false,
        })
        const patchPayloads: Array<Record<string, unknown>> = []
        server.use(
            http.get('http://localhost:8787/budgets*', ({ request }) => {
                const month = new URL(request.url).searchParams.get('month')
                return HttpResponse.json({
                    data: month === originalBudget.month ? [originalBudget] : [],
                })
            }),
            http.patch('http://localhost:8787/budgets/budget-1', async ({ request }) => {
                patchPayloads.push((await request.json()) as Record<string, unknown>)
                return HttpResponse.json({
                    data: { ...originalBudget, amount: 200 },
                })
            }),
        )

        render(
            <>
                <MonthLocationProbe />
                <SetSelectedMonth month="2026-06" />
                <BudgetRouteHarness />
            </>,
            { initialEntries: ['/budgets?month=2026-05'] },
        )

        await waitForElementToBeRemoved(() => screen.queryByText(/Loading budgets/i))
        await user.click(screen.getByRole('button', { name: /Groceries/ }))
        const editDialog = await screen.findByRole('dialog', { name: 'Groceries — Household' })
        expect(screen.queryByText('Budget month')).not.toBeInTheDocument()

        fireEvent.click(screen.getByTestId('set-selected-month'))
        expect(screen.getByTestId('location-probe')).toHaveTextContent('/budgets?month=2026-06')
        expect(editDialog).toBeInTheDocument()
        expect(screen.queryByText('Budget month')).not.toBeInTheDocument()

        const amount = screen.getByLabelText<HTMLInputElement>(/Amount/)
        await user.clear(amount)
        await user.type(amount, '200')
        await user.click(screen.getByRole('button', { name: 'Save changes' }))

        await waitFor(() => {
            expect(patchPayloads).toEqual([
                {
                    categoryId: 'cat-1',
                    budgetSectionId: 'budget-section-1',
                    amount: 200,
                },
            ])
        })
    })

    it('moves an existing budget between persisted sections without changing its category or month', async () => {
        const user = userEvent.setup()
        const originalBudget = createBudget({
            month: '2026-06',
            amount: 100,
            spent: 0,
            remaining: 100,
            progress: 0,
            isOverBudget: false,
        })
        const sections = [
            createBudgetSection({
                id: 'budget-section-1',
                name: 'Household',
                month: '2026-06',
            }),
            createBudgetSection({
                id: 'budget-section-transport',
                name: 'Transport',
                month: '2026-06',
            }),
        ]
        const patchPayloads: Array<Record<string, unknown>> = []
        server.use(
            http.get('http://localhost:8787/budgets*', () =>
                HttpResponse.json({ data: [originalBudget] }),
            ),
            http.get('http://localhost:8787/budget-sections*', () =>
                HttpResponse.json({ data: sections, nextCursor: null }),
            ),
            http.patch('http://localhost:8787/budgets/budget-1', async ({ request }) => {
                const payload = (await request.json()) as Record<string, unknown>
                patchPayloads.push(payload)
                return HttpResponse.json({
                    data: {
                        ...originalBudget,
                        budgetSectionId: 'budget-section-transport',
                        budgetSection: {
                            id: 'budget-section-transport',
                            name: 'Transport',
                            month: originalBudget.month,
                        },
                    },
                })
            }),
        )

        render(<BudgetRouteHarness />, { initialEntries: ['/budgets?month=2026-06'] })
        await user.click(await screen.findByRole('button', { name: /Groceries/ }))
        await user.click(screen.getByRole('combobox', { name: 'Budget section' }))
        await user.click(await screen.findByRole('option', { name: 'Transport' }))
        await user.click(screen.getByRole('button', { name: 'Save changes' }))

        await waitFor(() => {
            expect(patchPayloads).toEqual([
                {
                    categoryId: 'cat-1',
                    budgetSectionId: 'budget-section-transport',
                    amount: 100,
                },
            ])
        })
    })
})
