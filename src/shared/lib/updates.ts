import { onlineManager } from '@tanstack/react-query'
import * as Updates from 'expo-updates'

import { flushMutationQueue } from './mutation-queue'
import { assertOnline, OfflineError } from './network'
import { captureError } from './observability'
import { queryClient } from './query-client'

export { useUpdates } from 'expo-updates'

export const minCheckIntervalMs = 30 * 60 * 1000
export const settleTimeoutMs = 10_000

const settlePollMs = 100

let lastCheckAt: number | null = null
let checking = false
let checkFailureReported = false

const deferredWork = new Set<() => boolean>()

export function registerDeferredWork(isWaiting: () => boolean): () => void {
  deferredWork.add(isWaiting)
  return () => deferredWork.delete(isWaiting)
}

function checkedRecently(): boolean {
  return lastCheckAt !== null && Date.now() - lastCheckAt < minCheckIntervalMs
}

export async function checkForUpdate(): Promise<void> {
  if (__DEV__ || !Updates.isEnabled || checking || checkedRecently()) {
    return
  }

  checking = true
  try {
    await assertOnline()
    const check = await Updates.checkForUpdateAsync()
    if (check.isAvailable || check.isRollBackToEmbedded) {
      await Updates.fetchUpdateAsync()
    }
    lastCheckAt = Date.now()
  } catch (cause) {
    if (!(cause instanceof OfflineError) && !checkFailureReported) {
      checkFailureReported = true
      captureError(cause, { operation: 'updates.check' })
    }
  } finally {
    checking = false
  }
}

function hasUnsettledWork(): boolean {
  const sending = queryClient
    .getMutationCache()
    .getAll()
    .some(({ state }) => state.status === 'pending' && !state.isPaused)

  return sending || [...deferredWork].some((isWaiting) => isWaiting())
}

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

export type ApplyUpdateResult = 'reloading' | 'offline' | 'busy' | 'failed'

export async function applyUpdate(): Promise<ApplyUpdateResult> {
  const deadline = Date.now() + settleTimeoutMs

  for (;;) {
    if (!onlineManager.isOnline()) {
      return 'offline'
    }
    if (!hasUnsettledWork()) {
      if (!(await flushMutationQueue(queryClient))) {
        return 'failed'
      }
      if (!hasUnsettledWork()) {
        break
      }
    }
    if (Date.now() >= deadline) {
      return 'busy'
    }
    await wait(settlePollMs)
  }

  try {
    await Updates.reloadAsync()
    return 'reloading'
  } catch (cause) {
    captureError(cause, { operation: 'updates.reload' })
    return 'failed'
  }
}

export function reportEmergencyLaunch(): void {
  if (!__DEV__ && Updates.isEmergencyLaunch) {
    captureError(new Error('Arranque de emergencia: el update no pudo arrancar'), {
      reason: Updates.emergencyLaunchReason,
    })
  }
}
