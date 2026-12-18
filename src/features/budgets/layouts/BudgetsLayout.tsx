import { Outlet } from 'react-router-dom'

import { QueryState } from '@/components/feedback'
import { PageHeader } from '@/components/layout'
import { Alert, Stack } from '@/components/ui'

import { useBudgetMonthData } from '@/features/budgets/hooks/use-budget-month-data'

import { getErrorMessage } from '@/shared/errors'
import { MonthNavigator, useSelectedMonth } from '@/shared/month'

export const BudgetsLayout = () => {
    const { month, label, goToPreviousMonth, goToNextMonth } = useSelectedMonth()
    const monthlyData = useBudgetMonthData(month)
    const { budgetsQuery, budgetSectionsQuery, budgets, hasBudgetsData, hasBudgetSectionsData } =
        monthlyData

    return (
        <section aria-labelledby="budgets-heading">
            <PageHeader
                id="budgets-heading"
                title="Budgets"
                description="Plan monthly spending by category and section."
                hideTitle
            />

            <Stack gap={4}>
                <MonthNavigator
                    label={label}
                    onPreviousMonth={goToPreviousMonth}
                    onNextMonth={goToNextMonth}
                />

                <Stack gap={3}>
                    <QueryState
                        isLoading={budgetsQuery.isLoading && !hasBudgetsData}
                        isError={budgetsQuery.isError && !hasBudgetsData}
                        loadingLabel="Loading budgets"
                        errorTitle="Could not load budgets"
                        errorMessage={getErrorMessage(budgetsQuery.error, '')}
                        fallbackErrorMessage="Please refresh and try again."
                        onRetry={() => void budgetsQuery.refetch()}
                        className="mb-0"
                    />

                    <QueryState
                        isLoading={
                            hasBudgetsData &&
                            budgets.length === 0 &&
                            budgetSectionsQuery.isLoading &&
                            !hasBudgetSectionsData
                        }
                        isError={false}
                        loadingLabel="Loading budget sections"
                        errorTitle="Could not load budget sections"
                        fallbackErrorMessage="Please refresh and try again."
                        className="mb-0"
                    />

                    {(budgetsQuery.isError && hasBudgetsData) || budgetSectionsQuery.isError ? (
                        <Stack gap={3}>
                            {budgetsQuery.isError && hasBudgetsData ? (
                                <Alert
                                    variant="warning"
                                    role="status"
                                    title="Budget list refresh failed"
                                    description={
                                        getErrorMessage(budgetsQuery.error, '') ||
                                        'Please try again in a moment.'
                                    }
                                    action={{
                                        label: 'Retry',
                                        disabled: budgetsQuery.isFetching,
                                        onClick: () => void budgetsQuery.refetch(),
                                    }}
                                    className="mb-0"
                                />
                            ) : null}

                            {budgetSectionsQuery.isError ? (
                                <Alert
                                    variant="warning"
                                    role="status"
                                    title="Could not load budget sections"
                                    description="Existing budgets remain available using their saved section details."
                                    action={{
                                        label: 'Retry',
                                        disabled: budgetSectionsQuery.isFetching,
                                        onClick: () => void budgetSectionsQuery.refetch(),
                                    }}
                                    className="mb-0"
                                />
                            ) : null}
                        </Stack>
                    ) : null}

                    <Outlet context={monthlyData} />
                </Stack>
            </Stack>
        </section>
    )
}

export default BudgetsLayout
