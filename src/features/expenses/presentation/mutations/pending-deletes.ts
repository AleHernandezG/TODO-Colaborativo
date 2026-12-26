import type { QueryClient } from '@tanstack/react-query'

import { useDeletingRowsStore } from '../stores/deleting-rows-store'
import {
  type DeleteExpenseVariables,
  type DeleteSettlementVariables,
  expenseMutationKeys,
} from './expense-mutations'

export function hasExpenseDeletesAwaitingUndo(client: QueryClient): boolean {
  const pendingVariables = <T>(mutationKey: readonly string[]) =>
    client
      .getMutationCache()
      .findAll({ mutationKey, status: 'pending' })
      .map(({ state }) => state.variables as T)

  const sent = [
    ...pendingVariables<DeleteExpenseVariables>(expenseMutationKeys.removeExpense).map(
      ({ expenseId }) => expenseId,
    ),
    ...pendingVariables<DeleteSettlementVariables>(expenseMutationKeys.removeSettlement).map(
      ({ settlementId }) => settlementId,
    ),
  ]

  return useDeletingRowsStore.getState().ids.some((id) => !sent.includes(id))
}
