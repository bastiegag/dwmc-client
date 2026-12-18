import { useCallback, useMemo, useState } from 'react'

import { useBudgetSections } from '@/features/budgets/hooks/use-budget-sections'
import { useBudgets } from '@/features/budgets/hooks/use-budgets'
import { useCreateBudget } from '@/features/budgets/hooks/use-create-budget'
import { useCreateBudgetSection } from '@/features/budgets/hooks/use-create-budget-section'
import { useDeleteBudget } from '@/features/budgets/hooks/use-delete-budget'
import { useDeleteBudgetSection } from '@/features/budgets/hooks/use-delete-budget-section'
import { useUpdateBudget } from '@/features/budgets/hooks/use-update-budget'
import { useUpdateBudgetSection } from '@/features/budgets/hooks/use-update-budget-section'
import { useBudgetsLayoutContext } from '@/features/budgets/layouts/budgets-layout-context'
import type {
    BudgetFormInput,
    BudgetFormValues,
    BudgetSectionFormValues,
} from '@/features/budgets/schemas/budget.schema'
import type { Budget, BudgetSection } from '@/features/budgets/types/budget.types'
import { useSections } from '@/features/categories'

import { getErrorMessage } from '@/shared/errors'

type BudgetSectionRef = Pick<BudgetSection, 'id' | 'name' | 'month'>

export const useBudgetPlan = () => {
    const monthlyData = useBudgetsLayoutContext()
    const { month, budgetsQuery, budgetSectionsQuery, budgetSections, groupedSections } =
        monthlyData
    const [activeBudget, setActiveBudget] = useState<Budget | null>(null)
    const [scopeSection, setScopeSection] = useState<BudgetSectionRef | null>(null)
    const [dialogMonth, setDialogMonth] = useState(month)
    const [isDialogOpen, setDialogOpen] = useState(false)
    const [formError, setFormError] = useState<string | null>(null)
    const [activeSection, setActiveSection] = useState<BudgetSectionRef | null>(null)
    const [sectionDialogMonth, setSectionDialogMonth] = useState(month)
    const [isSectionDialogOpen, setSectionDialogOpen] = useState(false)
    const [sectionFormError, setSectionFormError] = useState<string | null>(null)

    const categorySectionsQuery = useSections()
    const createMutation = useCreateBudget()
    const updateMutation = useUpdateBudget()
    const deleteMutation = useDeleteBudget()
    const createSectionMutation = useCreateBudgetSection()
    const updateSectionMutation = useUpdateBudgetSection()
    const deleteSectionMutation = useDeleteBudgetSection()

    const dialogMonthQuery = useBudgets(
        { month: dialogMonth },
        isDialogOpen && dialogMonth !== month,
    )
    const dialogBudgetsQuery = dialogMonth === month ? budgetsQuery : dialogMonthQuery
    const dialogBudgetSectionsQuery = useBudgetSections(
        dialogMonth,
        isDialogOpen && dialogMonth !== month,
    )
    const dialogSectionsQuery =
        dialogMonth === month ? budgetSectionsQuery : dialogBudgetSectionsQuery

    const openCreate = useCallback((section: BudgetSectionRef) => {
        setDialogMonth(section.month)
        setActiveBudget(null)
        setScopeSection(section)
        setFormError(null)
        setDialogOpen(true)
    }, [])

    const openAddSection = useCallback(() => {
        setSectionDialogMonth(month)
        setActiveSection(null)
        setSectionFormError(null)
        setSectionDialogOpen(true)
    }, [month])

    const openEditSection = useCallback(
        (sectionId: string) => {
            const group = groupedSections.find((section) => section.sectionId === sectionId)
            const persisted = budgetSections.find((section) => section.id === sectionId)
            const budgetMetadata = group?.budgets[0]?.budgetSection
            const sectionName = persisted?.name ?? group?.sectionName ?? budgetMetadata?.name
            if (!sectionName) return

            setSectionDialogMonth(month)
            setActiveSection({ id: sectionId, name: sectionName, month })
            setSectionFormError(null)
            setSectionDialogOpen(true)
        },
        [budgetSections, groupedSections, month],
    )

    const openEdit = useCallback((budget: Budget) => {
        setDialogMonth(budget.month)
        setActiveBudget(budget)
        setScopeSection(null)
        setFormError(null)
        setDialogOpen(true)
    }, [])

    const handleSubmit = async (values: BudgetFormValues) => {
        setFormError(null)
        try {
            if (activeBudget) {
                await updateMutation.mutateAsync({
                    id: activeBudget.id,
                    month: activeBudget.month,
                    input: {
                        categoryId: values.categoryId,
                        budgetSectionId: values.budgetSectionId,
                        amount: values.amount,
                    },
                })
            } else {
                await createMutation.mutateAsync(values)
            }
            setDialogOpen(false)
            setActiveBudget(null)
            setScopeSection(null)
        } catch (error) {
            setFormError(getErrorMessage(error, 'Unable to save budget. Please try again.'))
        }
    }

    const handleDelete = async () => {
        if (!activeBudget) return
        await deleteMutation.mutateAsync({ id: activeBudget.id, month: activeBudget.month })
        setDialogOpen(false)
        setActiveBudget(null)
        setScopeSection(null)
    }

    const handleSectionSubmit = async (values: BudgetSectionFormValues) => {
        setSectionFormError(null)
        try {
            if (activeSection) {
                await updateSectionMutation.mutateAsync({
                    id: activeSection.id,
                    month: sectionDialogMonth,
                    input: { name: values.name },
                })
            } else {
                await createSectionMutation.mutateAsync({
                    name: values.name,
                    month: sectionDialogMonth,
                })
            }
            setSectionDialogOpen(false)
            setActiveSection(null)
        } catch (error) {
            setSectionFormError(getErrorMessage(error, 'Unable to save budget section.'))
        }
    }

    const handleDeleteSection = async () => {
        if (!activeSection) return
        await deleteSectionMutation.mutateAsync({
            id: activeSection.id,
            month: sectionDialogMonth,
        })
        setSectionDialogOpen(false)
        setActiveSection(null)
    }

    const dialogInitialValues = useMemo<BudgetFormInput | undefined>(() => {
        if (!activeBudget) {
            return scopeSection
                ? {
                      categoryId: '',
                      budgetSectionId: scopeSection.id,
                      month: dialogMonth,
                      amount: '0',
                  }
                : undefined
        }
        return {
            categoryId: activeBudget.category.id,
            budgetSectionId: activeBudget.budgetSectionId,
            month: activeBudget.month,
            amount: String(activeBudget.amount),
        }
    }, [activeBudget, dialogMonth, scopeSection])

    const dialogBudgetSections = useMemo<BudgetSectionRef[]>(() => {
        const available = (dialogSectionsQuery.data ?? [])
            .filter((section) => section.month === dialogMonth)
            .map(({ id, name, month: sectionMonth }) => ({
                id,
                name,
                month: sectionMonth,
            }))
        const fallbackSections = [activeBudget?.budgetSection, scopeSection].filter(
            (section): section is BudgetSectionRef =>
                section !== null &&
                section !== undefined &&
                section.month === dialogMonth &&
                !available.some((candidate) => candidate.id === section.id),
        )
        return [...available, ...fallbackSections]
    }, [activeBudget, dialogMonth, dialogSectionsQuery.data, scopeSection])

    const dialogSectionName =
        dialogBudgetSections.find((section) => section.id === dialogInitialValues?.budgetSectionId)
            ?.name ?? activeBudget?.budgetSection.name
    const dialogCategorySections = categorySectionsQuery.data ?? []
    const sectionInitialValues = useMemo(
        () => ({
            name: activeSection?.name ?? '',
            month: sectionDialogMonth,
        }),
        [activeSection?.name, sectionDialogMonth],
    )
    const canDeleteSection =
        activeSection !== null &&
        groupedSections.find((section) => section.sectionId === activeSection.id)?.budgets
            .length === 0

    const handleDialogOpenChange = useCallback((open: boolean) => {
        if (open) return
        setDialogOpen(false)
        setActiveBudget(null)
        setScopeSection(null)
        setFormError(null)
    }, [])

    const handleSectionDialogOpenChange = useCallback((open: boolean) => {
        if (open) return
        setSectionDialogOpen(false)
        setActiveSection(null)
        setSectionFormError(null)
    }, [])

    return {
        ...monthlyData,
        activeBudget,
        activeSection,
        categorySectionsQuery,
        dialogBudgetSections,
        dialogBudgetSectionsQuery: dialogSectionsQuery,
        dialogBudgetsQuery,
        dialogCategorySections,
        dialogInitialValues,
        dialogMonth,
        dialogSectionName,
        formError,
        handleDelete,
        handleDeleteSection,
        handleDialogOpenChange,
        handleSectionDialogOpenChange,
        handleSectionSubmit,
        handleSubmit,
        isDialogOpen,
        isSectionDialogOpen,
        isPending: createMutation.isPending || updateMutation.isPending,
        isDeletePending: deleteMutation.isPending,
        isSectionPending: createSectionMutation.isPending || updateSectionMutation.isPending,
        isDeleteSectionPending: deleteSectionMutation.isPending,
        openAddSection,
        openCreate,
        openEdit,
        openEditSection,
        sectionDialogMonth,
        sectionFormError,
        sectionInitialValues,
        canDeleteSection,
    }
}
