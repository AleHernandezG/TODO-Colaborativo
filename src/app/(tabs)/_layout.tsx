import { Redirect } from 'expo-router'
import { NativeTabs } from 'expo-router/unstable-native-tabs'
import { useMemo } from 'react'
import { useTranslation } from 'react-i18next'

import {
  useActiveCommunityHydrated,
  useActiveCommunityStore,
  useActiveMembershipSync,
  useMyCommunities,
  useOpenCommunity,
} from '@/features/community'
import { usePushNotifications } from '@/features/notifications'
import { LoadingScreen } from '@/shared/ui/LoadingScreen'
import { tabLabelSize, usePalette } from '@/theme'

export default function TabsLayout() {
  const { t } = useTranslation()
  const hydrated = useActiveCommunityHydrated()
  const activeCommunityId = useActiveCommunityStore((state) => state.membership?.community.id)

  if (!hydrated) {
    return <LoadingScreen label={t('session.starting')} />
  }

  if (!activeCommunityId) {
    return <Redirect href="/" />
  }

  return <ListTabs activeCommunityId={activeCommunityId} />
}

function ListTabs({ activeCommunityId }: { activeCommunityId: string }) {
  const { t } = useTranslation()
  const palette = usePalette()
  const { data: mine } = useMyCommunities()
  const openCommunity = useOpenCommunity()
  const pushCommunityIds = useMemo(
    () => [...new Set([activeCommunityId, ...(mine ?? []).map((m) => m.community.id)])].sort(),
    [activeCommunityId, mine],
  )

  useActiveMembershipSync()
  usePushNotifications(pushCommunityIds, openCommunity)

  return (
    <NativeTabs
      backBehavior="initialRoute"
      backgroundColor={palette.surface}
      indicatorColor={palette.primary}
      iconColor={{ default: palette.textMuted, selected: palette.onPrimary }}
      labelStyle={{
        default: { color: palette.textMuted, fontSize: tabLabelSize },
        selected: { color: palette.text, fontSize: tabLabelSize },
      }}
      labelVisibilityMode="labeled"
    >
      <NativeTabs.Trigger name="list">
        <NativeTabs.Trigger.Icon md="checklist" sf="checklist" />
        <NativeTabs.Trigger.Label>{t('tabs.list')}</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="expenses">
        <NativeTabs.Trigger.Icon md="payments" sf="eurosign.circle" />
        <NativeTabs.Trigger.Label>{t('tabs.expenses')}</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
    </NativeTabs>
  )
}
