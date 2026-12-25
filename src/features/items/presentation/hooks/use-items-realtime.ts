import { useQueryClient } from '@tanstack/react-query'
import { useCallback, useEffect, useRef } from 'react'

import { useAppForeground } from '@/shared/hooks/use-app-foreground'

import { supabaseItemRepository } from '../../data/supabase-item-repository'
import { useItemsChannelStatus, useItemsChannelStore } from '../stores/items-channel-store'
import { itemsKey } from './use-items'

const eventCoalesceMs = 300
const subscribeSettleMs = 1500

export function useItemsRealtime(communityId: string) {
  const queryClient = useQueryClient()
  const status = useItemsChannelStatus(communityId)
  const scheduleRefresh = useRef<(delay: number) => void>(() => {})

  useEffect(() => {
    const key = itemsKey(communityId)
    const { setStatus, clear } = useItemsChannelStore.getState()
    let timer: ReturnType<typeof setTimeout> | undefined
    let stopped = false

    const refresh = () => {
      if (stopped) {
        return
      }
      if (queryClient.isMutating() > 0) {
        timer = setTimeout(refresh, eventCoalesceMs)
        return
      }
      void queryClient.invalidateQueries({ queryKey: key })
    }

    const schedule = (delay: number) => {
      if (stopped) {
        return
      }
      clearTimeout(timer)
      timer = setTimeout(refresh, delay)
    }

    scheduleRefresh.current = schedule

    const unsubscribe = supabaseItemRepository.subscribe(communityId, {
      onChange: () => schedule(eventCoalesceMs),
      onStatus: (next) => {
        if (stopped) {
          return
        }
        setStatus(communityId, next)
        if (next === 'connected') {
          schedule(subscribeSettleMs)
        }
      },
    })

    return () => {
      stopped = true
      clearTimeout(timer)
      scheduleRefresh.current = () => {}
      unsubscribe()
      clear()
    }
  }, [communityId, queryClient])

  useAppForeground(useCallback(() => scheduleRefresh.current(eventCoalesceMs), []))

  return status
}
