import AsyncStorage from '@react-native-async-storage/async-storage'
import { createAsyncStoragePersister } from '@tanstack/query-async-storage-persister'
import type { Query } from '@tanstack/react-query'
import type {
  PersistedClient,
  Persister,
  PersistQueryClientProviderProps,
} from '@tanstack/react-query-persist-client'

import { buildInfo } from './build-info'
import {
  mergeMutationQueues,
  readMutationQueue,
  saveMutationQueue,
  setAsideUnknown,
  shouldPersistMutation,
  withSetAside,
} from './mutation-queue'
import { captureError } from './observability'

export { shouldPersistMutation }

export const cacheMaxAgeMs = 7 * 24 * 60 * 60 * 1000

const cacheKey = 'query-cache'

export function shouldPersistQuery(query: Query): boolean {
  return query.state.status === 'success' && query.meta?.persist === true
}

export function cacheBuster(): string {
  const { version, updateId } = buildInfo()
  return `${version}-${updateId ?? 'base'}`
}

const cachePersister = createAsyncStoragePersister({ storage: AsyncStorage, key: cacheKey })

async function readCache(): Promise<PersistedClient | undefined> {
  try {
    return await cachePersister.restoreClient()
  } catch (cause) {
    captureError(cause, { operation: 'query_cache.read' })
    return undefined
  }
}

function hasUsableQueries(cache: PersistedClient): boolean {
  return cache.buster === cacheBuster() && Date.now() - cache.timestamp <= cacheMaxAgeMs
}

async function dropCachedMutations(cache: PersistedClient): Promise<void> {
  try {
    await AsyncStorage.setItem(
      cacheKey,
      JSON.stringify({ ...cache, clientState: { ...cache.clientState, mutations: [] } }),
    )
  } catch (cause) {
    captureError(cause, { operation: 'query_cache.write' })
  }
}

const persister: Persister = {
  persistClient: async (client) => {
    const { mutations, queries } = client.clientState
    const queueSaved = await saveMutationQueue(mutations)
    await cachePersister.persistClient({
      ...client,
      clientState: { queries, mutations: queueSaved ? [] : withSetAside(mutations) },
    })
  },
  restoreClient: async () => {
    const [queue, cache] = await Promise.all([readMutationQueue(), readCache()])
    const cachedMutations = cache?.clientState?.mutations ?? []
    const mutations = mergeMutationQueues(setAsideUnknown(cachedMutations), queue)

    if (cache && cachedMutations.length > 0 && (await saveMutationQueue(mutations))) {
      await dropCachedMutations(cache)
    }

    return {
      timestamp: Date.now(),
      buster: cacheBuster(),
      clientState: {
        queries: cache && hasUsableQueries(cache) ? (cache.clientState?.queries ?? []) : [],
        mutations,
      },
    }
  },
  removeClient: () => cachePersister.removeClient(),
}

export const persistOptions: PersistQueryClientProviderProps['persistOptions'] = {
  persister,
  maxAge: cacheMaxAgeMs,
  buster: cacheBuster(),
  dehydrateOptions: {
    shouldDehydrateQuery: shouldPersistQuery,
    shouldDehydrateMutation: shouldPersistMutation,
  },
}
