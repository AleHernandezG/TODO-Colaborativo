import { useSyncStatus } from './use-sync-status'

export type Read = {
  data: unknown
  error: unknown
  failureReason: unknown
  isFetching: boolean
  refetch: () => Promise<unknown>
}

export type ReadsPhase = 'ready' | 'offline' | 'error' | 'loading'

export type Reads = {
  phase: ReadsPhase
  error: unknown
  loadError: unknown
  isFetching: boolean
  refetch: () => Promise<unknown>
}

export function useReads(reads: Read[]): Reads {
  const { online } = useSyncStatus()
  const missing = reads.filter((read) => read.data === undefined)
  const error = (missing.find((read) => read.error) ?? reads.find((read) => read.error))?.error
  const failure = reads.find((read) => read.failureReason)?.failureReason

  let phase: ReadsPhase = 'loading'
  if (missing.length === 0) {
    phase = 'ready'
  } else if (!online) {
    phase = 'offline'
  } else if (missing.some((read) => read.error)) {
    phase = 'error'
  }

  return {
    phase,
    error: error ?? null,
    loadError: error ?? failure ?? null,
    isFetching: reads.some((read) => read.isFetching),
    refetch: () => Promise.all(reads.map((read) => read.refetch())),
  }
}
