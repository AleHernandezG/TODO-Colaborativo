import { type Mutation, onlineManager, useMutationState } from '@tanstack/react-query'
import { useMemo, useSyncExternalStore } from 'react'

import type {
  AddItemVariables,
  EditItemVariables,
  ItemMutationVariables,
} from '../mutations/item-mutations'
import { itemMutationKeys } from '../mutations/item-mutations'

type PendingChange = {
  communityId: string
  itemId: string
  isPaused: boolean
  submittedAt: number
}

let reconnectedAt = Date.now()

onlineManager.subscribe((online) => {
  if (online) {
    reconnectedAt = Date.now()
  }
})

function subscribeToConnection(onChange: () => void) {
  return onlineManager.subscribe(onChange)
}

function changedItem({ options, state }: Mutation): { communityId: string; itemId: string } | null {
  switch (options.mutationKey?.[1]) {
    case itemMutationKeys.add[1]: {
      const { communityId, id } = state.variables as AddItemVariables
      return { communityId, itemId: id }
    }
    case itemMutationKeys.edit[1]: {
      const { communityId, itemId } = state.variables as EditItemVariables
      return { communityId, itemId }
    }
    case itemMutationKeys.togglePurchased[1]:
    case itemMutationKeys.remove[1]: {
      const { communityId, item } = state.variables as ItemMutationVariables
      return { communityId, itemId: item.id }
    }
    default:
      return null
  }
}

function pendingChange(mutation: Mutation): PendingChange | null {
  const change = changedItem(mutation)
  return change
    ? { ...change, isPaused: mutation.state.isPaused, submittedAt: mutation.state.submittedAt }
    : null
}

export function useQueuedItemIds(communityId: string): ReadonlySet<string> {
  const online = useSyncExternalStore(subscribeToConnection, () => onlineManager.isOnline())
  const lastReconnection = useSyncExternalStore(subscribeToConnection, () => reconnectedAt)
  const changes = useMutationState({
    filters: { mutationKey: ['items'], status: 'pending' },
    select: pendingChange,
  })

  return useMemo(() => {
    const ids = new Set<string>()
    for (const change of changes) {
      if (change?.communityId !== communityId) {
        continue
      }
      if ((!online && change.isPaused) || change.submittedAt < lastReconnection) {
        ids.add(change.itemId)
      }
    }
    return ids
  }, [changes, communityId, online, lastReconnection])
}
