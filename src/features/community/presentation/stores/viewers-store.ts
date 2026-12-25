import { useMemo } from 'react'
import { create } from 'zustand'

import { othersViewing } from '../../domain/viewers'

type ViewersState = {
  communityId: string | null
  present: string[]
  setPresent: (communityId: string, present: string[]) => void
  clear: () => void
}

const nobody: string[] = []

export const useViewersStore = create<ViewersState>((set) => ({
  communityId: null,
  present: nobody,
  setPresent: (communityId, present) => set({ communityId, present }),
  clear: () => set({ communityId: null, present: nobody }),
}))

export function useOthersViewing(communityId: string, username: string): string[] {
  const present = useViewersStore((state) =>
    state.communityId === communityId ? state.present : nobody,
  )
  return useMemo(() => othersViewing(present, username), [present, username])
}
