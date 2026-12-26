import { useEffect } from 'react'
import { useTranslation } from 'react-i18next'

import { useSessionStore } from '@/features/session'
import { useSnackbar } from '@/shared/hooks/use-snackbar'
import { captureMessage } from '@/shared/lib/observability'

import { lostCommunityFrom } from '../../domain/lost-community'
import { checkActiveMembership } from '../../domain/my-memberships'
import { useActiveCommunityStore } from '../stores/active-community-store'
import { useLostCommunityStore } from '../stores/lost-community-store'
import { useMyCommunities } from './use-my-communities'

export function useActiveMembershipSync() {
  const { t } = useTranslation()
  const showSnackbar = useSnackbar()
  const { data, isSuccess, isFetchedAfterMount, isFetching } = useMyCommunities()

  useEffect(() => {
    if (!data || !isSuccess || !isFetchedAfterMount || isFetching) {
      return
    }

    const { membership, setMembership, leave } = useActiveCommunityStore.getState()
    const check = checkActiveMembership(membership, data)

    if (check.status === 'refreshed') {
      setMembership(check.membership)
      return
    }

    if (check.status === 'replaced') {
      setMembership(check.membership)
      showSnackbar(
        t('lists.removedAndMoved', {
          name: check.lostCommunityName,
          next: check.membership.community.name,
        }),
      )
      return
    }

    if (check.status === 'none') {
      const { sessionLost, acknowledgeLoss } = useSessionStore.getState()
      if (sessionLost && membership) {
        useLostCommunityStore.getState().remember(lostCommunityFrom(membership, Date.now()))
        captureMessage('Sesión anónima perdida con una lista activa', 'warning')
        acknowledgeLoss()
        leave()
        return
      }
      leave()
      showSnackbar(t('lists.removed', { name: check.lostCommunityName }))
    }
  }, [data, isSuccess, isFetchedAfterMount, isFetching, showSnackbar, t])
}
