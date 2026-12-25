import { useIsMutating, useMutation, useQueryClient } from '@tanstack/react-query'

import { supabaseCommunityRepository } from '../../data/supabase-community-repository'
import type { Membership } from '../../domain/community'
import { joinCommunity } from '../../domain/join-community'
import type { JoinRejectionStatus } from '../../domain/join-rejection'
import { useEnterCommunity } from './use-enter-community'
import { myCommunitiesKey } from './use-my-communities'
import { myPinStateKey } from './use-my-pin-state'

const mutationKey = ['join-community']

type JoinCommunityInput = { joinCode: string; username: string; pin: string }

type JoinCommunityHandlers = {
  onEntered: (membership: Membership) => void
  onRejected: (status: JoinRejectionStatus, joinCode: string) => void
  onFailure: (cause: unknown) => void
}

export function useJoinCommunity({ onEntered, onRejected, onFailure }: JoinCommunityHandlers) {
  const queryClient = useQueryClient()
  const enterCommunity = useEnterCommunity()
  const isPending = useIsMutating({ mutationKey }) > 0

  const { mutate } = useMutation({
    mutationKey,
    networkMode: 'always',
    mutationFn: (input: JoinCommunityInput) => joinCommunity(supabaseCommunityRepository, input),
    onSuccess: async (result, { joinCode }) => {
      if (result.status !== 'ok') {
        onRejected(result.status, joinCode)
        return
      }
      await enterCommunity(result.membership)
      void queryClient.invalidateQueries({
        queryKey: myPinStateKey(result.membership.community.id),
      })
      onEntered(result.membership)
    },
    onError: (cause) => {
      void queryClient.invalidateQueries({ queryKey: myCommunitiesKey })
      onFailure(cause)
    },
  })

  const join = (input: JoinCommunityInput) => {
    if (queryClient.isMutating({ mutationKey }) === 0) {
      mutate(input)
    }
  }

  return { join, isPending }
}
