import { type Mutation, onlineManager, useMutationState } from '@tanstack/react-query'
import { useMemo, useSyncExternalStore } from 'react'

export type QueuedChange = { communityId: string; id: string }

type DescribeChange = (mutation: Mutation) => QueuedChange | null

let reconnectedAt = Date.now()

onlineManager.subscribe((online) => {
  if (online) {
    reconnectedAt = Date.now()
  }
})

function subscribeToConnection(onChange: () => void) {
  return onlineManager.subscribe(onChange)
}

export function useQueuedIds(communityId: string, describe: DescribeChange): ReadonlySet<string> {
  const online = useSyncExternalStore(subscribeToConnection, () => onlineManager.isOnline())
  const lastReconnection = useSyncExternalStore(subscribeToConnection, () => reconnectedAt)
  const changes = useMutationState({
    filters: { status: 'pending' },
    select: (mutation) => {
      const change = describe(mutation)
      return change
        ? { ...change, isPaused: mutation.state.isPaused, submittedAt: mutation.state.submittedAt }
        : null
    },
  })

  return useMemo(() => {
    const ids = new Set<string>()
    for (const change of changes) {
      if (change?.communityId !== communityId) {
        continue
      }
      if ((!online && change.isPaused) || change.submittedAt < lastReconnection) {
        ids.add(change.id)
      }
    }
    return ids
  }, [changes, communityId, online, lastReconnection])
}
