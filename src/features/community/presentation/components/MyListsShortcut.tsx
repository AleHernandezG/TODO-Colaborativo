import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Text, View } from 'react-native'

import { useFailureMessage } from '@/shared/hooks/use-failure-message'
import { Button } from '@/shared/ui/Button'

import { useMyCommunities } from '../hooks/use-my-communities'
import { useOpenCommunity } from '../hooks/use-open-community'
import { MembershipList } from './MembershipList'

export function MyListsShortcut() {
  const { t } = useTranslation()
  const failureMessage = useFailureMessage()
  const openCommunity = useOpenCommunity()
  const { data = [], error, status, isFetching, refetch } = useMyCommunities()
  const [lastError, setLastError] = useState<Error | null>(null)

  if (status === 'error' && error !== lastError) {
    setLastError(error)
  }
  if (status === 'success' && lastError !== null) {
    setLastError(null)
  }

  const hasLists = data.length > 0
  const loadErrorMessage = useMemo(() => {
    if (lastError === null) {
      return ''
    }
    const message = t(hasLists ? 'lists.mayBeMissing' : 'lists.checkError')
    return failureMessage(lastError, message, { timeout: message, unreachable: message })
  }, [lastError, hasLists, failureMessage, t])

  return (
    <>
      {hasLists ? (
        <View className="gap-3">
          <Text
            accessibilityRole="header"
            className="text-xl font-semibold text-content dark:text-content-dark"
          >
            {t('lists.backToYours')}
          </Text>
          <MembershipList
            memberships={data}
            activeCommunityId={null}
            onSelect={({ community }) => openCommunity(community.id)}
          />
        </View>
      ) : null}

      {lastError ? (
        <View className="gap-3 rounded-lg border border-line bg-surface p-4 dark:border-line-dark dark:bg-surface-dark">
          <Text
            accessibilityLiveRegion="polite"
            className="text-base text-danger dark:text-danger-dark"
          >
            {loadErrorMessage}
          </Text>
          <Button
            label={t('common.retry')}
            icon="refresh"
            onPress={() => void refetch()}
            loading={isFetching}
            variant="secondary"
            size="sm"
          />
        </View>
      ) : null}
    </>
  )
}
