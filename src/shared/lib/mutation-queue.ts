import AsyncStorage from '@react-native-async-storage/async-storage'
import {
  dehydrate,
  type DehydratedState,
  type Mutation,
  type MutationKey,
  type QueryClient,
} from '@tanstack/react-query'

import { captureError } from './observability'

export type QueuedMutation = DehydratedState['mutations'][number]

export const mutationQueueKey = 'mutation-queue-v1'

let lastQueued: string | null = null
let lastWrite: Promise<boolean> = Promise.resolve(true)
let unreadable = false
let writeFailureReported = false
let setAside: unknown[] = []
let canResume: (mutationKey: MutationKey) => boolean = () => true

export function resumeOnlyWhen(isKnown: (mutationKey: MutationKey) => boolean): void {
  canResume = isKnown
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null

function isResumable(entry: unknown): entry is QueuedMutation {
  return (
    isRecord(entry) &&
    Array.isArray(entry.mutationKey) &&
    isRecord(entry.state) &&
    isRecord(entry.state.variables) &&
    typeof entry.state.submittedAt === 'number' &&
    canResume(entry.mutationKey)
  )
}

export function setAsideUnknown(entries: unknown[]): QueuedMutation[] {
  const known = entries.filter(isResumable)
  if (known.length < entries.length) {
    const unknown = entries.filter((entry) => !isResumable(entry))
    const bySerialized = new Map(
      [...setAside, ...unknown].map((entry) => [JSON.stringify(entry), entry]),
    )
    setAside = [...bySerialized.values()]
    captureError(new Error('Hay cambios en cola que esta versión no entiende'), {
      operation: 'mutation_queue.set_aside',
      count: unknown.length,
    })
  }
  return known
}

export function withSetAside(mutations: QueuedMutation[]): QueuedMutation[] {
  return [...(setAside as QueuedMutation[]), ...mutations]
}

export function shouldPersistMutation(mutation: Mutation): boolean {
  return mutation.state.isPaused
}

function withoutContext(mutation: QueuedMutation): QueuedMutation {
  return { ...mutation, state: { ...mutation.state, context: undefined } }
}

async function writeQueue(serialized: string): Promise<boolean> {
  try {
    await AsyncStorage.setItem(mutationQueueKey, serialized)
    return true
  } catch (cause) {
    if (lastQueued === serialized) {
      lastQueued = null
    }
    if (!writeFailureReported) {
      writeFailureReported = true
      captureError(cause, { operation: 'mutation_queue.write' })
    }
    return false
  }
}

export function saveMutationQueue(mutations: QueuedMutation[]): Promise<boolean> {
  if (unreadable) {
    return Promise.resolve(false)
  }

  const serialized = JSON.stringify(withSetAside(mutations.map(withoutContext)))
  if (serialized !== lastQueued) {
    lastQueued = serialized
    lastWrite = lastWrite.then(() => writeQueue(serialized))
  }
  return lastWrite
}

function parseQueue(stored: string): unknown[] | null {
  try {
    const queue: unknown = JSON.parse(stored)
    return Array.isArray(queue) ? queue : null
  } catch {
    return null
  }
}

async function keepUnreadableCopy(stored: string): Promise<void> {
  captureError(new Error('La cola guardada no se puede leer'), {
    operation: 'mutation_queue.parse',
  })
  try {
    await AsyncStorage.setItem(`${mutationQueueKey}-unreadable-${Date.now()}`, stored)
    await AsyncStorage.removeItem(mutationQueueKey)
  } catch (cause) {
    unreadable = true
    captureError(cause, { operation: 'mutation_queue.keep_copy' })
  }
}

export async function readMutationQueue(): Promise<QueuedMutation[]> {
  lastQueued = null
  unreadable = false
  setAside = []

  let stored: string | null
  try {
    stored = await AsyncStorage.getItem(mutationQueueKey)
  } catch (cause) {
    unreadable = true
    captureError(cause, { operation: 'mutation_queue.read' })
    return []
  }

  if (stored === null) {
    return []
  }

  const queue = parseQueue(stored)
  if (queue === null) {
    await keepUnreadableCopy(stored)
    return []
  }
  return setAsideUnknown(queue)
}

const identity = ({ mutationKey, state }: QueuedMutation) =>
  JSON.stringify([mutationKey, state.submittedAt, state.variables])

export function mergeMutationQueues(...queues: QueuedMutation[][]): QueuedMutation[] {
  const byIdentity = new Map(queues.flat().map((mutation) => [identity(mutation), mutation]))
  return [...byIdentity.values()].sort((a, b) => a.state.submittedAt - b.state.submittedAt)
}

export async function flushMutationQueue(client: QueryClient): Promise<boolean> {
  const { mutations } = dehydrate(client, {
    shouldDehydrateMutation: shouldPersistMutation,
    shouldDehydrateQuery: () => false,
  })
  const saved = await saveMutationQueue(mutations)
  return saved || mutations.length === 0
}
