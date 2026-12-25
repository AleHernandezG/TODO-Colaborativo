import { useEffect } from 'react'

import { supabasePresenceRepository } from '../../data/supabase-presence-repository'
import { useOthersViewing, useViewersStore } from '../stores/viewers-store'

export function useViewers(communityId: string, username: string) {
  useEffect(() => {
    const { setPresent, clear } = useViewersStore.getState()
    const stopWatching = supabasePresenceRepository.watch({ communityId, username }, (present) =>
      setPresent(communityId, present),
    )
    return () => {
      stopWatching()
      clear()
    }
  }, [communityId, username])

  return useOthersViewing(communityId, username)
}
