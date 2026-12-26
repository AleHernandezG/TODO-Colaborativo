import { onlineManager } from '@tanstack/react-query'
import { useSyncExternalStore } from 'react'
import { create } from 'zustand'

import { applyUpdate, type ApplyUpdateResult, useUpdates } from '../lib/updates'

type UpdateProblem = Exclude<ApplyUpdateResult, 'reloading' | 'offline'>

type UpdateOfferState = {
  dismissedId: string | null
  restarting: boolean
  problem: UpdateProblem | null
}

export const useUpdateOfferStore = create<UpdateOfferState>(() => ({
  dismissedId: null,
  restarting: false,
  problem: null,
}))

async function restart() {
  if (useUpdateOfferStore.getState().restarting) {
    return
  }
  useUpdateOfferStore.setState({ restarting: true, problem: null })
  const result = await applyUpdate()
  if (result !== 'reloading') {
    useUpdateOfferStore.setState({
      restarting: false,
      problem: result === 'offline' ? null : result,
    })
  }
}

const subscribeToConnection = (onChange: () => void) => onlineManager.subscribe(onChange)

export function useUpdateOffer() {
  const online = useSyncExternalStore(subscribeToConnection, () => onlineManager.isOnline())
  const { isUpdatePending, downloadedUpdate } = useUpdates()
  const { dismissedId, restarting, problem } = useUpdateOfferStore()
  const offeredId = downloadedUpdate?.updateId ?? 'rollback'

  return {
    visible: online && isUpdatePending && dismissedId !== offeredId,
    restarting,
    problem,
    restart,
    dismiss: () => useUpdateOfferStore.setState({ dismissedId: offeredId, problem: null }),
  }
}
