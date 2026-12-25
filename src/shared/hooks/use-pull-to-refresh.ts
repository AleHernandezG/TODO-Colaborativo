import { useState } from 'react'

export function usePullToRefresh(refetch: () => Promise<unknown>, isFetching: boolean) {
  const [pulled, setPulled] = useState(false)

  const onRefresh = () => {
    setPulled(true)
    void refetch().finally(() => setPulled(false))
  }

  return { refreshing: pulled && isFetching, onRefresh }
}
