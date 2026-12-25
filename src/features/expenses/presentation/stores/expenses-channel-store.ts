import { create } from 'zustand'

import type { ExpensesChannelStatus } from '../../domain/expense-repository'

type ExpensesChannelState = {
  communityId: string | null
  status: ExpensesChannelStatus
  setStatus: (communityId: string, status: ExpensesChannelStatus) => void
  clear: () => void
}

export const useExpensesChannelStore = create<ExpensesChannelState>((set) => ({
  communityId: null,
  status: 'connecting',
  setStatus: (communityId, status) => set({ communityId, status }),
  clear: () => set({ communityId: null, status: 'connecting' }),
}))

export function useExpensesChannelStatus(communityId: string): ExpensesChannelStatus {
  return useExpensesChannelStore((state) =>
    state.communityId === communityId ? state.status : 'connecting',
  )
}
