import type { Mutation } from '@tanstack/react-query'

import { type QueuedChange, useQueuedIds } from '@/shared/hooks/use-queued-ids'

import type {
  AddItemVariables,
  EditItemVariables,
  ItemMutationVariables,
} from '../mutations/item-mutations'
import { itemMutationKeys } from '../mutations/item-mutations'

function changedItem({ options, state }: Mutation): QueuedChange | null {
  if (options.mutationKey?.[0] !== itemMutationKeys.add[0]) {
    return null
  }

  switch (options.mutationKey[1]) {
    case itemMutationKeys.add[1]: {
      const { communityId, id } = state.variables as AddItemVariables
      return { communityId, id }
    }
    case itemMutationKeys.edit[1]: {
      const { communityId, itemId } = state.variables as EditItemVariables
      return { communityId, id: itemId }
    }
    case itemMutationKeys.togglePurchased[1]:
    case itemMutationKeys.remove[1]: {
      const { communityId, item } = state.variables as ItemMutationVariables
      return { communityId, id: item.id }
    }
    default:
      return null
  }
}

export function useQueuedItemIds(communityId: string): ReadonlySet<string> {
  return useQueuedIds(communityId, changedItem)
}
