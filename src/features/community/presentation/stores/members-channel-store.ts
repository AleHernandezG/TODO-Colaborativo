import { create } from 'zustand'

import type { MembersChannelStatus } from '../../domain/community-repository'

type MembersChannelState = {
  communityId: string | null
  status: MembersChannelStatus
  setStatus: (communityId: string, status: MembersChannelStatus) => void
  clear: () => void
}

export const useMembersChannelStore = create<MembersChannelState>((set) => ({
  communityId: null,
  status: 'connecting',
  setStatus: (communityId, status) => set({ communityId, status }),
  clear: () => set({ communityId: null, status: 'connecting' }),
}))

export function useMembersChannelStatus(
  communityId: string | null | undefined,
): MembersChannelStatus {
  return useMembersChannelStore((state) =>
    communityId && state.communityId === communityId ? state.status : 'connecting',
  )
}
