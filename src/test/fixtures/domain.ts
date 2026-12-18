import type { Account } from '@/features/accounts/types/account.types'
import type { Budget, BudgetSection } from '@/features/budgets/types/budget.types'
import type { Category } from '@/features/categories/types/category.types'
import type { Section, SectionWithCategories } from '@/features/categories/types/section.types'
import type {
    Transaction,
    TransactionOverview,
} from '@/features/transactions/types/transaction.types'

const fixtureTimestamp = '2024-01-01T00:00:00.000Z'

export const createAccount = (overrides: Partial<Account> = {}): Account => ({
    id: 'a1',
    name: 'Checking',
    isSystem: false,
    currentBalance: 1250.75,
    goal: null,
    color: 'primary',
    icon: 'wallet',
    createdAt: fixtureTimestamp,
    updatedAt: fixtureTimestamp,
    ...overrides,
})

export const createCategory = (overrides: Partial<Category> = {}): Category => ({
    id: 'cat-1',
    name: 'Groceries',
    icon: 'shopping-cart',
    sectionId: 'section-1',
    isSystem: false,
    createdAt: fixtureTimestamp,
    updatedAt: fixtureTimestamp,
    ...overrides,
})

export const createUncategorizedCategory = (overrides: Partial<Category> = {}): Category =>
    createCategory({
        id: 'uncategorized',
        name: 'Uncategorized',
        icon: 'coins',
        isSystem: true,
        ...overrides,
    })

export const createSection = (overrides: Partial<Section> = {}): Section => ({
    id: 'section-1',
    name: 'Food',
    color: 'success',
    isSystem: false,
    createdAt: fixtureTimestamp,
    updatedAt: fixtureTimestamp,
    ...overrides,
})

export const createSectionWithCategories = (
    categories: Category[] = [createCategory()],
    overrides: Partial<Section> = {},
): SectionWithCategories => ({
    ...createSection(overrides),
    categories,
})

export const createUncategorizedSection = (
    overrides: Partial<SectionWithCategories> = {},
): SectionWithCategories => ({
    ...createSectionWithCategories([createUncategorizedCategory()], {
        id: 'other',
        name: 'Other',
        isSystem: true,
    }),
    ...overrides,
})

export const createBudgetSection = (overrides: Partial<BudgetSection> = {}): BudgetSection => ({
    id: 'budget-section-1',
    userProfileId: 'user-1',
    name: 'Household',
    month: '2026-06',
    createdAt: fixtureTimestamp,
    updatedAt: fixtureTimestamp,
    ...overrides,
})

export const createBudget = (overrides: Partial<Budget> = {}): Budget => ({
    id: 'budget-1',
    budgetSectionId: 'budget-section-1',
    budgetSection: {
        id: 'budget-section-1',
        name: 'Household',
        month: '2026-06',
    },
    month: '2026-06',
    amount: 500,
    spent: 600,
    remaining: -100,
    progress: 120,
    isOverBudget: true,
    transactionCount: 4,
    createdAt: fixtureTimestamp,
    updatedAt: fixtureTimestamp,
    category: {
        id: 'cat-1',
        name: 'Groceries',
        icon: 'shopping-cart',
        sectionId: 'section-1',
        section: {
            id: 'section-1',
            name: 'Food',
            color: 'primary',
        },
    },
    ...overrides,
})

export const createTransaction = (overrides: Partial<Transaction> = {}): Transaction => ({
    id: 'tx-1',
    type: 'EXPENSE',
    amount: 48.5,
    date: fixtureTimestamp,
    merchant: 'Local Market',
    note: 'Groceries for the week',
    accountId: 'a1',
    fromAccountId: null,
    toAccountId: null,
    categoryId: 'cat-1',
    createdAt: fixtureTimestamp,
    updatedAt: fixtureTimestamp,
    account: {
        id: 'a1',
        name: 'Checking',
        isSystem: false,
        color: 'primary',
        icon: 'wallet',
    },
    category: {
        id: 'cat-1',
        name: 'Groceries',
        icon: 'shopping-cart',
        sectionId: 'section-1',
    },
    ...overrides,
})

export const createTransactionOverview = (
    overrides: Partial<TransactionOverview> = {},
): TransactionOverview => {
    const month = overrides.month ?? '2026-11'
    const [year, monthNumber] = month.split('-').map(Number)
    const daysInMonth = new Date(Date.UTC(year ?? 2026, monthNumber ?? 11, 0)).getUTCDate()
    const dailyCashFlow = Array.from({ length: daysInMonth }, (_, index) => {
        const date = `${month}-${String(index + 1).padStart(2, '0')}`
        const isActiveDay = date === `${month}-18`
        return {
            date,
            incomeTotal: isActiveDay ? 100 : 0,
            expenseTotal: isActiveDay ? 48.5 : 0,
            transferTotal: isActiveDay ? 20 : 0,
            netTotal: isActiveDay ? 51.5 : 0,
        }
    })

    return {
        month,
        totals: {
            incomeTotal: 100,
            expenseTotal: 48.5,
            transferTotal: 20,
            netTotal: 51.5,
            transactionCount: 3,
        },
        counts: { income: 1, expense: 1, transfer: 1 },
        dailyCashFlow,
        expenseBreakdown: [
            {
                categoryId: 'cat-1',
                name: 'Groceries',
                icon: 'shopping-cart',
                section: { id: 'section-1', name: 'Food', color: 'success' },
                total: 48.5,
                transactionCount: 1,
                percentage: 100,
            },
        ],
        ...overrides,
    }
}
