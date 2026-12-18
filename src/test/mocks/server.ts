import { setupServer } from 'msw/node'

import { accountHandlers } from './handlers/accounts'
import { authHandlers } from './handlers/auth'
import { budgetHandlers } from './handlers/budgets'
import { dashboardHandlers } from './handlers/dashboard'
import { profileHandlers } from './handlers/profile'
import { transactionHandlers } from './handlers/transactions'

export const server = setupServer(
    ...authHandlers,
    ...accountHandlers,
    ...transactionHandlers,
    ...dashboardHandlers,
    ...budgetHandlers,
    ...profileHandlers,
)
