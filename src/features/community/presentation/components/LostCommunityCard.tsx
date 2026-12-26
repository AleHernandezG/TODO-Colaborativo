import { useRouter } from 'expo-router'
import { useTranslation } from 'react-i18next'
import { Text, View } from 'react-native'

import { Button } from '@/shared/ui/Button'

import { useLostCommunity } from '../hooks/use-lost-community'

export function LostCommunityCard() {
  const { t } = useTranslation()
  const router = useRouter()
  const { lost, forget } = useLostCommunity()

  if (lost === null) {
    return null
  }

  return (
    <View className="gap-2 rounded-lg border border-line-strong bg-surface p-4 dark:border-line-strong-dark dark:bg-surface-dark">
      <Text
        accessibilityRole="header"
        className="text-lg font-bold text-content dark:text-content-dark"
      >
        {t('lists.lost.title', { name: lost.communityName })}
      </Text>
      <Text className="text-base text-content dark:text-content-dark">
        {t('lists.lost.body', { username: lost.username })}
      </Text>
      <View className="flex-row flex-wrap gap-3">
        <Button
          label={t('lists.lost.recover')}
          onPress={() => router.push({ pathname: '/join', params: { recover: '1' } })}
          variant="secondary"
          size="sm"
          fullWidth={false}
        />
        <Button
          label={t('lists.lost.discard')}
          onPress={forget}
          variant="text"
          size="sm"
          fullWidth={false}
        />
      </View>
    </View>
  )
}
