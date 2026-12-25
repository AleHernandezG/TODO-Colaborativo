import { type ChannelStatus, useConnectionState } from './use-connection-state'
import type { Reads } from './use-reads'

export function useReadsConnection(channel: ChannelStatus, reads: Reads) {
  const connection = useConnectionState({
    channel,
    loading: reads.isFetching,
    loadError: reads.loadError,
  })
  const explained = connection.status === 'offline' || connection.status === 'unreachable'

  return {
    ...connection,
    staleError: reads.phase === 'ready' && !explained ? reads.error : null,
  }
}
