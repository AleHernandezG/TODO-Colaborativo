import type { QueryClient } from '@tanstack/react-query'

import { useDeletingItemsStore } from '../stores/deleting-items-store'
import { itemMutationKeys, type ItemMutationVariables } from './item-mutations'

export function hasItemDeletesAwaitingUndo(client: QueryClient): boolean {
  const sent = client
    .getMutationCache()
    .findAll({ mutationKey: itemMutationKeys.remove, status: 'pending' })
    .map(({ state }) => (state.variables as ItemMutationVariables).item.id)

  return useDeletingItemsStore.getState().ids.some((id) => !sent.includes(id))
}
