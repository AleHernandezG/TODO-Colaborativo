import { useQueryClient } from '@tanstack/react-query'
import { useCallback } from 'react'
import { useTranslation } from 'react-i18next'

import { useFailureMessage } from '@/shared/hooks/use-failure-message'

import { allCommunityMembersKey } from './use-community-members'

export function useMemberChangeFailure(communityId: string) {
  const queryClient = useQueryClient()
  const { t } = useTranslation()
  const failureMessage = useFailureMessage()

  return useCallback(
    (cause: unknown, fallback: string) => {
      void queryClient.invalidateQueries({ queryKey: allCommunityMembersKey(communityId) })
      return failureMessage(cause, fallback, {
        offline: t('members.errors.offline'),
        timeout: t('members.errors.uncertain'),
        unreachable: t('members.errors.uncertain'),
      })
    },
    [communityId, failureMessage, queryClient, t],
  )
}
