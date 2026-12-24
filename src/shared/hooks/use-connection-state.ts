import { useCallback, useEffect, useState } from 'react'

import { describeFailure, type FailureKind } from '../lib/errors'
import { requestTimeoutMs } from '../lib/network'
import type { ConnectionStatus } from '../ui/StatusStrip'
import { useAppForeground } from './use-app-foreground'
import { useSyncStatus } from './use-sync-status'

export type ChannelStatus = 'connecting' | 'connected' | 'disconnected'

export const checkingAfterMs = 2000
export const unreachableAfterMs = requestTimeoutMs

const connectionFailures: FailureKind[] = ['unreachable', 'timeout']

type ConnectionInput = {
  channel: ChannelStatus
  loading: boolean
  loadError: unknown
}

export function useConnectionState({ channel, loading, loadError }: ConnectionInput): {
  status: ConnectionStatus
  code: string | null
} {
  const { online } = useSyncStatus()
  const [waited, setWaited] = useState<'none' | 'checking' | 'unreachable'>('none')
  const [stalled, setStalled] = useState(false)
  const [attempt, setAttempt] = useState(0)

  const failure = loadError ? describeFailure(loadError) : null
  const loadFailure = failure && connectionFailures.includes(failure.kind) ? failure : null
  const waiting = online && (channel !== 'connected' || loading || loadFailure !== null)

  useAppForeground(useCallback(() => setAttempt((current) => current + 1), []))

  useEffect(() => {
    if (!waiting) {
      return
    }
    const checking = setTimeout(() => setWaited('checking'), checkingAfterMs)
    const unreachable = setTimeout(() => setWaited('unreachable'), unreachableAfterMs)
    return () => {
      clearTimeout(checking)
      clearTimeout(unreachable)
      setWaited('none')
    }
  }, [waiting, attempt])

  useEffect(() => {
    if (!online || !loading) {
      return
    }
    const timer = setTimeout(() => setStalled(true), unreachableAfterMs)
    return () => {
      clearTimeout(timer)
      setStalled(false)
    }
  }, [online, loading, attempt])

  if (!online) {
    return { status: 'offline', code: null }
  }
  if (!waiting || waited === 'none') {
    return { status: 'ok', code: null }
  }
  if (waited === 'checking') {
    return { status: 'checking', code: null }
  }
  if (loadFailure) {
    return { status: 'unreachable', code: loadFailure.code ?? loadFailure.kind }
  }
  if (stalled) {
    return { status: 'unreachable', code: 'timeout' }
  }
  if (channel === 'connected') {
    return { status: 'checking', code: null }
  }
  return { status: 'channelDown', code: 'realtime' }
}
