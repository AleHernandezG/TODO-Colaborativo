import { onlineManager, QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, renderHook } from '@testing-library/react-native'
import type { PropsWithChildren } from 'react'

import { itemMutationKeys } from '../../mutations/item-mutations'
import { useQueuedItemIds } from '../use-queued-item-ids'

jest.mock('../../../data/supabase-item-repository', () => ({ supabaseItemRepository: {} }))

const home = 'community-1'

function deferred() {
  let resolve!: () => void
  let reject!: (error: Error) => void
  const promise = new Promise<void>((res, rej) => {
    resolve = res
    reject = rej
  })
  return { promise, resolve, reject }
}

function setup() {
  const client = new QueryClient({ defaultOptions: { mutations: { gcTime: Infinity } } })
  const wrapper = ({ children }: PropsWithChildren) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  )
  const send = (mutationKey: readonly string[], variables: unknown, request: Promise<void>) => {
    const mutation = client.getMutationCache().build(client, {
      mutationKey,
      scope: { id: 'items' },
      mutationFn: () => request,
    })
    mutation.execute(variables).catch(() => undefined)
  }
  return { client, wrapper, send }
}

const tick = () => new Promise((resolve) => setTimeout(resolve, 5))

describe('useQueuedItemIds', () => {
  beforeEach(() => onlineManager.setOnline(true))
  afterAll(() => onlineManager.setOnline(true))

  it('marca altas, ediciones, marcados y borrados hechos sin red, solo los de su lista', async () => {
    const { wrapper, send } = setup()
    const { result } = await renderHook(() => useQueuedItemIds(home), { wrapper })
    const never = new Promise<void>(() => undefined)

    await act(async () => {
      onlineManager.setOnline(false)
      send(itemMutationKeys.add, { communityId: home, id: 'added' }, never)
      send(itemMutationKeys.edit, { communityId: home, itemId: 'edited' }, never)
      send(itemMutationKeys.togglePurchased, { communityId: home, item: { id: 'toggled' } }, never)
      send(itemMutationKeys.remove, { communityId: home, item: { id: 'removed' } }, never)
      send(itemMutationKeys.add, { communityId: 'community-2', id: 'elsewhere' }, never)
      await tick()
    })

    expect([...result.current].sort()).toEqual(['added', 'edited', 'removed', 'toggled'])
  })

  it('no marca lo que se envía con red, tampoco lo que espera su turno', async () => {
    const { wrapper, send } = setup()
    const { result } = await renderHook(() => useQueuedItemIds(home), { wrapper })
    const never = new Promise<void>(() => undefined)
    await act(tick)

    await act(async () => {
      send(itemMutationKeys.add, { communityId: home, id: 'first' }, never)
      send(itemMutationKeys.add, { communityId: home, id: 'second' }, never)
      await tick()
    })

    expect(result.current.size).toBe(0)
  })

  it.each(['resolve', 'reject'] as const)(
    'al volver la red mantiene la marca hasta que el servidor contesta (%s)',
    async (answer) => {
      const { client, wrapper, send } = setup()
      const { result } = await renderHook(() => useQueuedItemIds(home), { wrapper })
      const request = deferred()

      await act(async () => {
        onlineManager.setOnline(false)
        send(itemMutationKeys.add, { communityId: home, id: 'milk' }, request.promise)
        await tick()
      })
      await act(async () => {
        onlineManager.setOnline(true)
        void client.resumePausedMutations()
        await tick()
      })

      expect(client.getMutationCache().getAll()[0]?.state.isPaused).toBe(false)
      expect([...result.current]).toEqual(['milk'])

      await act(async () => {
        request[answer](new Error('42501'))
        await tick()
      })

      expect(result.current.size).toBe(0)
    },
  )

  it('conserva la marca de una cola restaurada al abrir la app, aunque ya haya red', async () => {
    const { client, wrapper } = setup()
    client.getMutationCache().build(
      client,
      { mutationKey: itemMutationKeys.add },
      {
        context: undefined,
        data: undefined,
        error: null,
        failureCount: 0,
        failureReason: null,
        isPaused: true,
        status: 'pending',
        submittedAt: Date.now() - 60_000,
        variables: { communityId: home, id: 'yesterday' } as never,
      },
    )

    const { result } = await renderHook(() => useQueuedItemIds(home), { wrapper })

    expect([...result.current]).toEqual(['yesterday'])
  })
})
