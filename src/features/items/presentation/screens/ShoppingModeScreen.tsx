import { Redirect } from 'expo-router'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { BackHandler, RefreshControl, SectionList, Text, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'

import { useActiveCommunityStore } from '@/features/community'
import { useConnectionState } from '@/shared/hooks/use-connection-state'
import { useGoToTab } from '@/shared/hooks/use-go-to-tab'
import { usePullToRefresh } from '@/shared/hooks/use-pull-to-refresh'
import { useSnackbar } from '@/shared/hooks/use-snackbar'
import { useKeepAwakeSafe } from '@/shared/lib/keep-awake'
import { ActionBar } from '@/shared/ui/ActionBar'
import { Button } from '@/shared/ui/Button'
import { Chip } from '@/shared/ui/Chip'
import { Dialog } from '@/shared/ui/Dialog'
import { EmptyState } from '@/shared/ui/EmptyState'
import { ScreenHeader } from '@/shared/ui/ScreenHeader'
import { StatusStrip } from '@/shared/ui/StatusStrip'
import { tabularNums } from '@/theme'

import type { Item } from '../../domain/item'
import { groupItemsByAisle } from '../../domain/item-category'
import { ItemsLoadError, ItemsUnavailable } from '../components/ItemsUnavailable'
import { ShoppingItemRow } from '../components/ShoppingItemRow'
import { useItems } from '../hooks/use-items'
import { useQueuedItemIds } from '../hooks/use-queued-item-ids'
import { useTogglePurchased } from '../hooks/use-toggle-purchased'
import { useItemsChannelStatus } from '../stores/items-channel-store'

type ShoppingFilter = 'pending' | 'in_cart' | 'all'

const noItems: Item[] = []

export function ShoppingModeScreen() {
  const membership = useActiveCommunityStore((state) => state.membership)

  if (!membership) {
    return <Redirect href="/" />
  }

  return (
    <ShoppingModeView
      key={membership.community.id}
      communityId={membership.community.id}
      communityName={membership.community.name}
    />
  )
}

function ShoppingModeView({
  communityId,
  communityName,
}: {
  communityId: string
  communityName: string
}) {
  const { t } = useTranslation()
  const goToTab = useGoToTab()
  const showSnackbar = useSnackbar()

  useKeepAwakeSafe('shopping-mode')

  const { data, isLoading, isError, isPaused, isFetching, error, failureReason, refetch } =
    useItems(communityId)
  const items = data ?? noItems
  const { mutate: togglePurchased } = useTogglePurchased(communityId)
  const queuedIds = useQueuedItemIds(communityId)
  const channel = useItemsChannelStatus(communityId)
  const pull = usePullToRefresh(refetch, isFetching)
  const connection = useConnectionState({
    channel,
    loading: isFetching,
    loadError: error ?? failureReason,
  })

  const stripExplainsFailure =
    connection.status === 'offline' || connection.status === 'unreachable'

  const [filter, setFilter] = useState<ShoppingFilter>('pending')
  const [showFinishDialog, setShowFinishDialog] = useState(false)
  const [markedThisVisit, setMarkedThisVisit] = useState<ReadonlySet<string>>(() => new Set())

  const totalCount = items.length
  const purchasedCount = items.filter((item) => item.isPurchased).length
  const progressPercent = totalCount > 0 ? Math.round((purchasedCount / totalCount) * 100) : 0
  const boughtSomething = items.some((item) => item.isPurchased && markedThisVisit.has(item.id))

  const leave = useCallback(() => {
    if (boughtSomething) {
      setShowFinishDialog(true)
    } else {
      goToTab('/list')
    }
  }, [boughtSomething, goToTab])

  useEffect(() => {
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      if (showFinishDialog) {
        setShowFinishDialog(false)
      } else {
        leave()
      }
      return true
    })
    return () => subscription.remove()
  }, [showFinishDialog, leave])

  const sections = useMemo(() => {
    const visible = items.filter(
      (item) => filter === 'all' || item.isPurchased === (filter === 'in_cart'),
    )
    return groupItemsByAisle(visible).map((group) => ({
      key: group.category,
      title: t(group.metadata.translationKey),
      data: group.items,
    }))
  }, [items, filter, t])

  const toggle = useCallback(
    (item: Item) => {
      setMarkedThisVisit((current) => {
        const next = new Set(current)
        if (item.isPurchased) {
          next.delete(item.id)
        } else {
          next.add(item.id)
        }
        return next
      })
      togglePurchased(item)
    },
    [togglePurchased],
  )

  const renderItem = useCallback(
    ({ item }: { item: Item }) => (
      <ShoppingItemRow item={item} queued={queuedIds.has(item.id)} onToggle={() => toggle(item)} />
    ),
    [queuedIds, toggle],
  )

  const handleFinishPurchase = () => {
    setShowFinishDialog(false)
    showSnackbar(t('shoppingMode.finishSuccess', { count: purchasedCount }))
    goToTab('/list')
  }

  return (
    <SafeAreaView
      importantForAccessibility={showFinishDialog ? 'no-hide-descendants' : 'auto'}
      className="flex-1 bg-background dark:bg-background-dark"
    >
      <ScreenHeader
        title={t('shoppingMode.title', { name: communityName })}
        backIcon="close"
        backLabel={t('shoppingMode.exit')}
        onBack={leave}
      />
      <StatusStrip status={connection.status} code={connection.code} />

      <SectionList
        sections={sections}
        keyExtractor={(item) => item.id}
        renderItem={renderItem}
        initialNumToRender={14}
        maxToRenderPerBatch={10}
        windowSize={7}
        removeClippedSubviews
        updateCellsBatchingPeriod={50}
        contentContainerClassName="grow pb-6"
        refreshControl={<RefreshControl refreshing={pull.refreshing} onRefresh={pull.onRefresh} />}
        renderSectionHeader={({ section }) => (
          <AisleHeader title={section.title} count={section.data.length} />
        )}
        ListHeaderComponent={
          totalCount > 0 ? (
            <View className="gap-3 px-4 pt-3">
              {isError && !isPaused && !stripExplainsFailure ? (
                <ItemsLoadError
                  error={error}
                  retrying={isFetching}
                  onRetry={() => void refetch()}
                />
              ) : null}
              <Progress purchased={purchasedCount} total={totalCount} percent={progressPercent} />
              <View className="flex-row flex-wrap gap-3">
                <Chip
                  label={t('shoppingMode.tabs.pending')}
                  selected={filter === 'pending'}
                  onPress={() => setFilter('pending')}
                />
                <Chip
                  label={t('shoppingMode.tabs.inCart')}
                  selected={filter === 'in_cart'}
                  onPress={() => setFilter('in_cart')}
                />
                <Chip
                  label={t('shoppingMode.tabs.all')}
                  selected={filter === 'all'}
                  onPress={() => setFilter('all')}
                />
              </View>
            </View>
          ) : null
        }
        ListEmptyComponent={
          totalCount > 0 ? (
            <EmptyFilter filter={filter} />
          ) : (
            <ItemsUnavailable
              hasData={data !== undefined}
              isFetching={isFetching}
              isLoading={isLoading}
              isPaused={isPaused}
              isError={isError}
              error={error}
              onRetry={() => void refetch()}
            >
              <EmptyState
                title={t('shoppingMode.emptyTitle')}
                message={t('shoppingMode.empty')}
                action={{
                  label: t('shoppingMode.backToList'),
                  onPress: () => goToTab('/list'),
                }}
              />
            </ItemsUnavailable>
          )
        }
      />

      {totalCount > 0 ? (
        <ActionBar>
          <Button
            label={t('shoppingMode.finishButton')}
            icon="check"
            onPress={() => setShowFinishDialog(true)}
            accessibilityHint={t('shoppingMode.finishButtonHint')}
          />
        </ActionBar>
      ) : null}

      <Dialog
        visible={showFinishDialog}
        title={t('shoppingMode.finishDialog.title')}
        onDismiss={() => setShowFinishDialog(false)}
        confirmLabel={t('shoppingMode.finishDialog.confirm')}
        onConfirm={handleFinishPurchase}
        cancelLabel={t('common.cancel')}
      >
        <Text className="text-base text-content dark:text-content-dark">
          {t('shoppingMode.finishDialog.message', {
            purchased: purchasedCount,
            total: totalCount,
          })}
        </Text>
      </Dialog>
    </SafeAreaView>
  )
}

function Progress({
  purchased,
  total,
  percent,
}: {
  purchased: number
  total: number
  percent: number
}) {
  const { t } = useTranslation()
  return (
    <View accessible className="gap-2">
      <View className="flex-row flex-wrap items-center justify-between gap-2">
        <Text
          style={tabularNums}
          className="text-base font-medium text-content dark:text-content-dark"
        >
          {t('shoppingMode.progress', { purchased, total })}
        </Text>
        <Text style={tabularNums} className="text-base text-muted dark:text-muted-dark">
          {t('shoppingMode.percent', { percent })}
        </Text>
      </View>
      <View className="h-2 overflow-hidden rounded-full bg-line dark:bg-line-dark">
        <View
          style={{ width: `${percent}%` }}
          className="h-full rounded-full bg-primary dark:bg-primary-dark"
        />
      </View>
    </View>
  )
}

function AisleHeader({ title, count }: { title: string; count: number }) {
  return (
    <View
      accessible
      accessibilityRole="header"
      accessibilityLabel={`${title}, ${count}`}
      className="flex-row items-center justify-between gap-3 px-4 pb-1 pt-4"
    >
      <Text className="flex-1 text-lg font-semibold text-content dark:text-content-dark">
        {title}
      </Text>
      <Text style={tabularNums} className="text-sm text-muted dark:text-muted-dark">
        {count}
      </Text>
    </View>
  )
}

function EmptyFilter({ filter }: { filter: ShoppingFilter }) {
  const { t } = useTranslation()
  if (filter === 'in_cart') {
    return <EmptyState message={t('shoppingMode.emptyCart')} />
  }
  return (
    <EmptyState
      title={t('shoppingMode.allPurchasedTitle')}
      message={t('shoppingMode.allPurchased')}
    />
  )
}
