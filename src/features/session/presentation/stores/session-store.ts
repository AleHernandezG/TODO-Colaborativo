import AsyncStorage from '@react-native-async-storage/async-storage'
import { useEffect, useState } from 'react'
import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'

import type { Session } from '../../domain/session'
import type { SessionErrorReason } from '../../domain/session-error'

type SessionStatus = 'idle' | 'loading' | 'ready' | 'error'

type SessionState = {
  status: SessionStatus
  session: Session | null
  error: SessionErrorReason | null
  sessionLost: boolean
  start: () => void
  succeed: (session: Session) => void
  fail: (error: SessionErrorReason) => void
  acknowledgeLoss: () => void
}

export const useSessionStore = create<SessionState>()(
  persist(
    (set) => ({
      status: 'idle',
      session: null,
      error: null,
      sessionLost: false,
      start: () => set({ status: 'loading', error: null }),
      succeed: (session) =>
        set((state) => ({
          status: 'ready',
          session,
          error: null,
          sessionLost:
            state.sessionLost ||
            (state.session !== null && state.session.userId !== session.userId),
        })),
      fail: (error) => set({ status: 'error', error }),
      acknowledgeLoss: () => set({ sessionLost: false }),
    }),
    {
      name: 'session',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (state) => ({ session: state.session, sessionLost: state.sessionLost }),
    },
  ),
)

export function useSessionHydrated(): boolean {
  const [hydrated, setHydrated] = useState(() => useSessionStore.persist.hasHydrated())

  useEffect(() => {
    const unsubscribe = useSessionStore.persist.onFinishHydration(() => setHydrated(true))
    if (useSessionStore.persist.hasHydrated()) {
      setHydrated(true)
    }
    return unsubscribe
  }, [])

  return hydrated
}
