import { onlineManager, QueryClient } from '@tanstack/react-query'

import { useDeletingItemsStore } from '../../stores/deleting-items-store'
import { itemMutationKeys } from '../item-mutations'
import { hasItemDeletesAwaitingUndo } from '../pending-deletes'

const client = new QueryClient({ defaultOptions: { mutations: { gcTime: Infinity } } })

afterEach(() => {
  onlineManager.setOnline(true)
  client.clear()
  useDeletingItemsStore.setState({ ids: [] })
})

describe('hasItemDeletesAwaitingUndo', () => {
  it('espera mientras «Deshacer» sigue abierto y no cuando el borrado ya está en la cola', () => {
    expect(hasItemDeletesAwaitingUndo(client)).toBe(false)

    useDeletingItemsStore.getState().markDeleting('i1')
    expect(hasItemDeletesAwaitingUndo(client)).toBe(true)

    onlineManager.setOnline(false)
    void client
      .getMutationCache()
      .build(client, { mutationKey: itemMutationKeys.remove, mutationFn: async () => undefined })
      .execute({ communityId: 'c1', item: { id: 'i1' } } as never)
    expect(hasItemDeletesAwaitingUndo(client)).toBe(false)
  })
})
