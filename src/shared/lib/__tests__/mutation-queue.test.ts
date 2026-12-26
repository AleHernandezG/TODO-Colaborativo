import AsyncStorage from '@react-native-async-storage/async-storage'
import { onlineManager, QueryClient } from '@tanstack/react-query'
import { persistQueryClientRestore } from '@tanstack/react-query-persist-client'

import { flushMutationQueue, mutationQueueKey, resumeOnlyWhen } from '../mutation-queue'
import { captureError } from '../observability'
import { cacheMaxAgeMs, persistOptions } from '../query-persister'

jest.mock('../observability', () => ({ captureError: jest.fn() }))

jest.mock('../build-info', () => ({
  buildInfo: jest.fn(() => ({ version: '1.3.1', updateId: 'nuevo' })),
}))

function queuedAdd(id: string, submittedAt = 1) {
  return {
    mutationKey: ['items', 'add'],
    scope: { id: 'items' },
    state: {
      context: undefined,
      data: undefined,
      error: null,
      failureCount: 0,
      failureReason: null,
      isPaused: true,
      status: 'pending',
      variables: { id, name: 'Leche', quantity: 1, communityId: 'c1' },
      submittedAt,
    },
  }
}

async function storeCache(buster: string, mutations: unknown[], timestamp = Date.now()) {
  await AsyncStorage.setItem(
    'query-cache',
    JSON.stringify({ timestamp, buster, clientState: { mutations, queries: [cachedQuery] } }),
  )
}

const cachedQuery = {
  queryKey: ['items', 'c1'],
  queryHash: '["items","c1"]',
  state: { data: ['pan'], dataUpdatedAt: 1, status: 'success', fetchStatus: 'idle' },
}

const storeQueue = (mutations: unknown[]) =>
  AsyncStorage.setItem(mutationQueueKey, JSON.stringify(mutations))

const storedQueue = async () =>
  JSON.parse((await AsyncStorage.getItem(mutationQueueKey)) ?? '[]') as ReturnType<
    typeof queuedAdd
  >[]

const persist = (mutations: unknown[]) =>
  persistOptions.persister.persistClient({
    timestamp: Date.now(),
    buster: '1.3.1-nuevo',
    clientState: { mutations, queries: [] },
  } as never)

async function restore() {
  const client = new QueryClient()
  await persistQueryClientRestore({ queryClient: client, ...persistOptions })
  return client
}

const queuedIds = (client: QueryClient) =>
  client
    .getMutationCache()
    .getAll()
    .map((mutation) => (mutation.state.variables as { id: string }).id)

beforeEach(async () => {
  jest.restoreAllMocks()
  jest.mocked(captureError).mockClear()
  await AsyncStorage.clear()
  resumeOnlyWhen(() => true)
  onlineManager.setOnline(false)
})

afterAll(() => onlineManager.setOnline(true))

it('un cambio sin enviar sobrevive a un cambio de update', async () => {
  await storeCache('1.3.1-base', [queuedAdd('leche')])

  expect(queuedIds(await restore())).toEqual(['leche'])
})

it('las lecturas de otro update se tiran y las del mismo se conservan', async () => {
  await storeCache('1.3.1-base', [])
  expect((await restore()).getQueryData(['items', 'c1'])).toBeUndefined()

  await storeCache('1.3.1-nuevo', [])
  expect((await restore()).getQueryData(['items', 'c1'])).toEqual(['pan'])
})

it('la cola no caduca aunque la caché sí', async () => {
  await storeCache('1.3.1-nuevo', [queuedAdd('leche')], Date.now() - cacheMaxAgeMs - 1)

  const client = await restore()

  expect(queuedIds(client)).toEqual(['leche'])
  expect(client.getQueryData(['items', 'c1'])).toBeUndefined()
})

it('junta lo que dejó el código viejo con la cola nueva, en orden y sin repetir', async () => {
  await storeQueue([queuedAdd('pan', 2), queuedAdd('huevos', 3)])
  await storeCache('1.3.1-base', [queuedAdd('leche', 1), queuedAdd('pan', 2)])

  expect(queuedIds(await restore())).toEqual(['leche', 'pan', 'huevos'])
})

it('lo rescatado pasa a la cola y no vuelve a salir de la caché', async () => {
  await storeCache('1.3.1-base', [queuedAdd('leche')])
  await restore()
  expect((await storedQueue()).map((mutation) => mutation.state.variables.id)).toEqual(['leche'])

  await storeQueue([])

  expect(queuedIds(await restore())).toEqual([])
})

it('guarda la cola al momento y sin la foto de la lista', async () => {
  await restore()
  const added = queuedAdd('leche')

  await persist([{ ...added, state: { ...added.state, context: { previous: ['pan'] } } }])

  const [stored] = await storedQueue()
  expect(stored.state.variables.id).toBe('leche')
  expect(stored.state).not.toHaveProperty('context')
})

it('si no puede leer la cola no escribe encima y guarda lo nuevo en la caché', async () => {
  await storeQueue([queuedAdd('leche', 1)])
  const read = jest.mocked(AsyncStorage.getItem)
  const original = read.getMockImplementation()
  read.mockImplementation(async (key) => {
    if (key === mutationQueueKey) {
      throw new Error('disco')
    }
    return null
  })
  const client = await restore()
  read.mockImplementation(original)

  expect(queuedIds(client)).toEqual([])
  expect(captureError).toHaveBeenCalledTimes(1)

  await persist([queuedAdd('pan', 2)])
  await new Promise((resolve) => setTimeout(resolve, 20))

  expect(queuedIds(await restore())).toEqual(['leche', 'pan'])
})

it.each(['{roto', '{"version":2,"entries":[]}'])(
  'una cola ilegible se avisa, no impide arrancar y queda una copia: %s',
  async (stored) => {
    await AsyncStorage.setItem(mutationQueueKey, stored)

    expect(queuedIds(await restore())).toEqual([])
    expect(captureError).toHaveBeenCalledTimes(1)
    await persist([queuedAdd('pan')])

    const keys = await AsyncStorage.getAllKeys()
    const copy = keys.find((key) => key.startsWith(`${mutationQueueKey}-unreadable-`))
    expect(await AsyncStorage.getItem(copy ?? '')).toBe(stored)
    expect(queuedIds(await restore())).toEqual(['pan'])
  },
)

it('si no puede apartar una cola ilegible no escribe encima', async () => {
  await AsyncStorage.setItem(mutationQueueKey, '{roto')
  jest.mocked(AsyncStorage.setItem).mockRejectedValueOnce(new Error('disco lleno'))

  await restore()
  await persist([queuedAdd('pan')])

  expect(await AsyncStorage.getItem(mutationQueueKey)).toBe('{roto')
})

it('un cambio que esta versión no entiende no se envía, no se borra y no arrastra a los demás', async () => {
  const future = { ...queuedAdd('futuro', 1), mutationKey: ['items', 'reorder'] }
  await storeQueue([null, { mutationKey: ['items', 'add'] }, future, queuedAdd('leche', 2)])
  resumeOnlyWhen((key) => key[1] === 'add')

  expect(queuedIds(await restore())).toEqual(['leche'])
  await persist([])

  expect(await storedQueue()).toEqual([null, { mutationKey: ['items', 'add'] }, future])
  resumeOnlyWhen(() => true)
  expect(queuedIds(await restore())).toEqual(['futuro'])
})

it('lo que no entiende de la caché vieja pasa a la cola sin enviarse', async () => {
  await storeCache('1.3.1-base', [queuedAdd('leche'), { mutationKey: ['otra'] }])

  expect(queuedIds(await restore())).toEqual(['leche'])
  await persist([])

  expect(await storedQueue()).toEqual([{ mutationKey: ['otra'] }])
})

it('vaciar a disco antes de reiniciar guarda lo que está en pausa', async () => {
  await storeQueue([queuedAdd('leche')])
  const client = await restore()
  await AsyncStorage.removeItem(mutationQueueKey)

  expect(await flushMutationQueue(client)).toBe(true)
  expect(await storedQueue()).toHaveLength(1)
})
