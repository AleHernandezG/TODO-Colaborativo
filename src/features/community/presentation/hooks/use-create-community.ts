import { useIsMutating, useMutation, useQueryClient } from '@tanstack/react-query'

import { supabaseCommunityRepository } from '../../data/supabase-community-repository'
import type { Membership } from '../../domain/community'
import { createCommunity, type CreateCommunityResult } from '../../domain/create-community'
import { useEnterCommunity } from './use-enter-community'
import { myCommunitiesKey } from './use-my-communities'

const mutationKey = ['create-community']

type CreateCommunityInput = { name: string; username: string; pin: string }

type CreateCommunityHandlers = {
  onEntered: (membership: Membership) => void
  onRejected: (status: Exclude<CreateCommunityResult['status'], 'ok'>) => void
  onFailure: (cause: unknown) => void
}

export function useCreateCommunity({ onEntered, onRejected, onFailure }: CreateCommunityHandlers) {
  const queryClient = useQueryClient()
  const enterCommunity = useEnterCommunity()
  const isPending = useIsMutating({ mutationKey }) > 0

  const { mutate } = useMutation({
    mutationKey,
    networkMode: 'always',
    mutationFn: (input: CreateCommunityInput) =>
      createCommunity(supabaseCommunityRepository, input),
    onSuccess: async (result) => {
      if (result.status !== 'ok') {
        onRejected(result.status)
        return
      }
      await enterCommunity(result.membership)
      onEntered(result.membership)
    },
    onError: (cause) => {
      void queryClient.invalidateQueries({ queryKey: myCommunitiesKey })
      onFailure(cause)
    },
  })

  const create = (input: CreateCommunityInput) => {
    if (queryClient.isMutating({ mutationKey }) === 0) {
      mutate(input)
    }
  }

  return { create, isPending }
}
