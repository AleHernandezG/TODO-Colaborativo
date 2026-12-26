import { Redirect, useRouter } from 'expo-router'
import { useTranslation } from 'react-i18next'
import { ScrollView, Text, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'

import {
  LostCommunityCard,
  MyListsShortcut,
  useActiveCommunityHydrated,
  useActiveCommunityStore,
} from '@/features/community'
import { useSyncStatus } from '@/shared/hooks/use-sync-status'
import { ActionBar } from '@/shared/ui/ActionBar'
import { BuildTag } from '@/shared/ui/BuildTag'
import { Button } from '@/shared/ui/Button'
import { LoadingScreen } from '@/shared/ui/LoadingScreen'
import { StatusStrip } from '@/shared/ui/StatusStrip'
import { UpdateStrip } from '@/shared/ui/UpdateStrip'

export default function Landing() {
  const { t } = useTranslation()
  const router = useRouter()
  const { online } = useSyncStatus()
  const hydrated = useActiveCommunityHydrated()
  const membership = useActiveCommunityStore((state) => state.membership)

  if (!hydrated) {
    return <LoadingScreen label={t('session.starting')} />
  }

  if (membership) {
    return <Redirect href="/list" />
  }

  return (
    <SafeAreaView className="flex-1 bg-background dark:bg-background-dark">
      <StatusStrip
        status={online ? 'ok' : 'offline'}
        code={null}
        offlineLabel={t('landing.offlineStrip')}
      />
      <UpdateStrip />

      <ScrollView className="flex-1" contentContainerStyle={{ flexGrow: 1 }}>
        <View className="flex-1 justify-center gap-4 p-4">
          <Text
            accessibilityRole="header"
            className="text-4xl font-bold text-content dark:text-content-dark"
          >
            {t('landing.title')}
          </Text>
          <Text className="text-lg text-muted dark:text-muted-dark">{t('landing.subtitle')}</Text>
          <LostCommunityCard />
          <MyListsShortcut />
        </View>
      </ScrollView>

      <ActionBar>
        <View className="gap-3">
          <Button label={t('landing.createCommunity')} onPress={() => router.push('/create')} />
          <Button
            label={t('landing.joinCommunity')}
            onPress={() => router.push('/join')}
            variant="secondary"
          />
          <BuildTag />
        </View>
      </ActionBar>
    </SafeAreaView>
  )
}
