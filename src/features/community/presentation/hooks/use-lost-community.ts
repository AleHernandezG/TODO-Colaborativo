import { useEffect, useState } from 'react'

import { recoverableCommunity } from '../../domain/lost-community'
import { useLostCommunityStore } from '../stores/lost-community-store'

export function useLostCommunity() {
  const [now] = useState(() => Date.now())
  const stored = useLostCommunityStore((state) => state.lost)
  const forget = useLostCommunityStore((state) => state.forget)
  const lost = recoverableCommunity(stored, now)
  const expired = stored !== null && lost === null

  useEffect(() => {
    if (expired) {
      forget()
    }
  }, [expired, forget])

  return { lost, forget }
}
