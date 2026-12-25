import { create } from 'zustand'

import type { ItemsChannelStatus } from '../../domain/item-repository'

type ItemsChannelState = {
  communityId: string | null
  status: ItemsChannelStatus
  setStatus: (communityId: string, status: ItemsChannelStatus) => void
  clear: () => void
}

export const useItemsChannelStore = create<ItemsChannelState>((set) => ({
  communityId: null,
  status: 'connecting',
  setStatus: (communityId, status) => set({ communityId, status }),
  clear: () => set({ communityId: null, status: 'connecting' }),
}))

export function useItemsChannelStatus(communityId: string): ItemsChannelStatus {
  return useItemsChannelStore((state) =>
    state.communityId === communityId ? state.status : 'connecting',
  )
}
