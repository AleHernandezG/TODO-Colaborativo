import AsyncStorage from '@react-native-async-storage/async-storage'
import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'

import type { LostCommunity } from '../../domain/lost-community'

type LostCommunityState = {
  lost: LostCommunity | null
  remember: (lost: LostCommunity) => void
  forget: () => void
}

export const useLostCommunityStore = create<LostCommunityState>()(
  persist(
    (set) => ({
      lost: null,
      remember: (lost) => set({ lost }),
      forget: () => set({ lost: null }),
    }),
    {
      name: 'lost-community',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (state) => ({ lost: state.lost }),
    },
  ),
)
