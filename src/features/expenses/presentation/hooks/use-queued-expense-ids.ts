import type { Mutation } from '@tanstack/react-query'

import { type QueuedChange, useQueuedIds } from '@/shared/hooks/use-queued-ids'

import type {
  CreateExpenseVariables,
  CreateSettlementVariables,
  DeleteExpenseVariables,
  DeleteSettlementVariables,
} from '../mutations/expense-mutations'
import { expenseMutationKeys } from '../mutations/expense-mutations'

function changedMovement({ options, state }: Mutation): QueuedChange | null {
  switch (options.mutationKey?.join('/')) {
    case expenseMutationKeys.addExpense.join('/'):
    case expenseMutationKeys.addSettlement.join('/'): {
      const { communityId, id } = state.variables as
        CreateExpenseVariables | CreateSettlementVariables
      return { communityId, id }
    }
    case expenseMutationKeys.removeExpense.join('/'): {
      const { communityId, expenseId } = state.variables as DeleteExpenseVariables
      return { communityId, id: expenseId }
    }
    case expenseMutationKeys.removeSettlement.join('/'): {
      const { communityId, settlementId } = state.variables as DeleteSettlementVariables
      return { communityId, id: settlementId }
    }
    default:
      return null
  }
}

export function useQueuedExpenseIds(communityId: string): ReadonlySet<string> {
  return useQueuedIds(communityId, changedMovement)
}
