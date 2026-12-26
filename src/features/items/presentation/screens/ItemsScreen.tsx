import { Redirect, useRouter } from 'expo-router'
import { useCallback, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Pressable, RefreshControl, SectionList, Text, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'

import type { CatalogProductsById } from '@/features/catalog'
import { useCatalogProducts } from '@/features/catalog'
import type { Membership } from '@/features/community'
import {
  CommunityHeader,
  PinReminderCard,
  useActiveCommunityStore,
  useViewers,
  ViewersLine,
} from '@/features/community'
import { useConnectionState } from '@/shared/hooks/use-connection-state'
import { usePullToRefresh } from '@/shared/hooks/use-pull-to-refresh'
import { BuildTag } from '@/shared/ui/BuildTag'
import { Button } from '@/shared/ui/Button'
import { Chip } from '@/shared/ui/Chip'
import { EmptyState } from '@/shared/ui/EmptyState'
import { Icon } from '@/shared/ui/Icon'
import { IconButton } from '@/shared/ui/IconButton'
import { StatusStrip } from '@/shared/ui/StatusStrip'
import { UpdateStrip } from '@/shared/ui/UpdateStrip'
import { minTouchTarget } from '@/theme'

import type { Item } from '../../domain/item'
import { groupItemsByAisle } from '../../domain/item-category'
import { catalogImageProductIds, itemImageSource } from '../../domain/item-image-source'
import { AddItemBar } from '../components/AddItemBar'
import { EditItemDialog } from '../components/EditItemDialog'
import { ItemRow } from '../components/ItemRow'
import { ItemsLoadError, ItemsUnavailable } from '../components/ItemsUnavailable'
import { useAddItem } from '../hooks/use-add-item'
import { useDeleteItem } from '../hooks/use-delete-item'
import { useEditItem } from '../hooks/use-edit-item'
import { useExportListPdf } from '../hooks/use-export-list-pdf'
import { useItems } from '../hooks/use-items'
import { useItemsRealtime } from '../hooks/use-items-realtime'
import { useKeyboardVisible } from '../hooks/use-keyboard-visible'
import { useQueuedItemIds } from '../hooks/use-queued-item-ids'
import { useTogglePurchased } from '../hooks/use-toggle-purchased'

type Section = { kind: 'pending' | 'aisle' | 'purchased'; key: string; title: string; data: Item[] }

function catalogImageUrl(item: Item, products: CatalogProductsById): string | null {
  const source = itemImageSource(item)
  if (source.kind !== 'catalog') {
    return null
  }
  return products[source.productId]?.imageUrl ?? null
}

export function ItemsScreen() {
  const membership = useActiveCommunityStore((state) => state.membership)

  if (!membership) {
    return <Redirect href="/" />
  }

  return <ItemsView key={membership.community.id} membership={membership} />
}

function ItemsView({ membership }: { membership: Membership }) {
  const { community, username } = membership
  const { t } = useTranslation()
  const router = useRouter()
  const {
    data: items,
    isLoading,
    isError,
    isPaused,
    error,
    failureReason,
    isFetching,
    refetch,
  } = useItems(community.id)
  const addItem = useAddItem(community.id)
  const togglePurchased = useTogglePurchased(community.id)
  const editItem = useEditItem(community.id)
  const removeItem = useDeleteItem(community.id)
  const [itemBeingEdited, setItemBeingEdited] = useState<Item | null>(null)
  const [groupByAisle, setGroupByAisle] = useState(false)
  const [showPurchased, setShowPurchased] = useState(false)
  const queuedIds = useQueuedItemIds(community.id)
  const keyboardVisible = useKeyboardVisible()

  const uploadingImageItemId =
    editItem.isPending && editItem.variables?.image.kind === 'replace'
      ? editItem.variables.itemId
      : null

  const channel = useItemsRealtime(community.id)
  const connection = useConnectionState({
    channel,
    loading: isFetching,
    loadError: error ?? failureReason,
  })
  const stripExplainsFailure =
    connection.status === 'offline' || connection.status === 'unreachable'
  const pull = usePullToRefresh(refetch, isFetching)
  const viewers = useViewers(community.id, username)
  const { exportPdf, isExporting } = useExportListPdf({
    communityName: community.name,
    items,
  })

  const catalogIds = useMemo(() => catalogImageProductIds(items ?? []), [items])
  const catalogProducts = useCatalogProducts(catalogIds)

  const { sections, pendingCount, purchasedCount } = useMemo(() => {
    const all = items ?? []
    const pending = all.filter((item) => !item.isPurchased)
    const purchased = all.filter((item) => item.isPurchased)
    const result: Section[] = []

    if (groupByAisle) {
      for (const group of groupItemsByAisle(pending)) {
        result.push({
          kind: 'aisle',
          key: group.category,
          title: t(group.metadata.translationKey),
          data: group.items,
        })
      }
    } else if (pending.length > 0) {
      result.push({ kind: 'pending', key: 'pending', title: '', data: pending })
    }

    if (purchased.length > 0) {
      result.push({
        kind: 'purchased',
        key: 'purchased',
        title: t('items.sections.purchasedCount', { count: purchased.length }),
        data: showPurchased ? purchased : [],
      })
    }

    return {
      sections: result,
      pendingCount: pending.length,
      purchasedCount: purchased.length,
    }
  }, [items, groupByAisle, showPurchased, t])
  const hasItems = pendingCount + purchasedCount > 0

  const renderItem = useCallback(
    ({ item }: { item: Item }) => (
      <ItemRow
        item={item}
        queued={queuedIds.has(item.id)}
        uploadingImage={item.id === uploadingImageItemId}
        catalogImageUrl={catalogImageUrl(item, catalogProducts)}
        onToggle={() => togglePurchased.mutate(item)}
        onEdit={() => setItemBeingEdited(item)}
        onDelete={() => removeItem(item)}
      />
    ),
    [queuedIds, uploadingImageItemId, catalogProducts, togglePurchased, removeItem],
  )

  return (
    <SafeAreaView
      edges={['top', 'left', 'right']}
      importantForAccessibility={itemBeingEdited === null ? 'auto' : 'no-hide-descendants'}
      className="flex-1 bg-background dark:bg-background-dark"
    >
      <CommunityHeader
        active={membership}
        action={
          <IconButton
            icon="pdf"
            onPress={() => void exportPdf()}
            loading={isExporting}
            disabled={isLoading || !hasItems}
            accessibilityLabel={t('items.pdf.share')}
            accessibilityHint={t('items.pdf.buttonHint')}
          />
        }
      />
      <StatusStrip status={connection.status} code={connection.code} />
      <UpdateStrip />
      <AddItemBar onAdd={(input) => addItem.mutate(input)} />

      <SectionList
        sections={sections}
        keyExtractor={(item) => item.id}
        renderItem={renderItem}
        initialNumToRender={14}
        maxToRenderPerBatch={10}
        windowSize={7}
        removeClippedSubviews
        updateCellsBatchingPeriod={50}
        renderSectionHeader={({ section }) => {
          if (section.kind === 'pending') {
            return null
          }
          if (section.kind === 'aisle') {
            return <AisleHeader title={section.title} />
          }
          return (
            <PurchasedHeader
              title={section.title}
              count={purchasedCount}
              expanded={showPurchased}
              onToggle={() => setShowPurchased((current) => !current)}
            />
          )
        }}
        contentContainerClassName="grow pb-6"
        keyboardShouldPersistTaps="handled"
        refreshControl={<RefreshControl refreshing={pull.refreshing} onRefresh={pull.onRefresh} />}
        ListHeaderComponent={
          <View className="gap-3 px-4 pt-3">
            {connection.status === 'offline' ? null : <ViewersLine names={viewers} />}

            <PinReminderCard communityId={community.id} username={username} />

            {isError && hasItems && !isPaused && !stripExplainsFailure ? (
              <ItemsLoadError error={error} retrying={isFetching} onRetry={() => void refetch()} />
            ) : null}

            {pendingCount > 0 ? (
              <View className="flex-row flex-wrap items-center justify-between gap-2 pb-3">
                <Text
                  accessibilityRole="header"
                  className="text-base font-semibold text-content dark:text-content-dark"
                >
                  {t('items.sections.pendingCount', { count: pendingCount })}
                </Text>
                <Chip
                  label={t('items.grouping.byAisle')}
                  selected={groupByAisle}
                  onPress={() => setGroupByAisle((current) => !current)}
                  accessibilityHint={t('items.grouping.hint')}
                />
              </View>
            ) : null}

            {hasItems && pendingCount === 0 ? <AllDoneNotice /> : null}
          </View>
        }
        ListEmptyComponent={
          <ItemsUnavailable
            hasData={items !== undefined}
            isFetching={isFetching}
            isLoading={isLoading}
            isPaused={isPaused}
            isError={isError}
            error={error}
            onRetry={() => void refetch()}
          >
            <EmptyState
              title={t('items.emptyTitle')}
              message={t('items.empty')}
              action={{
                label: t('items.invite'),
                accessibilityHint: t('items.inviteHint'),
                icon: 'personAdd',
                onPress: () => router.push('/members'),
              }}
            />
          </ItemsUnavailable>
        }
        ListFooterComponent={
          <View className="gap-4 px-4 pt-4">
            {hasItems && !keyboardVisible ? (
              <Button
                label={t('items.shoppingMode.button')}
                icon="shoppingCart"
                onPress={() => router.push('/shopping-mode')}
                variant="secondary"
                accessibilityHint={t('items.shoppingMode.buttonHint')}
              />
            ) : null}
            <BuildTag />
          </View>
        }
      />

      <EditItemDialog
        item={itemBeingEdited}
        catalogImageUrl={
          itemBeingEdited === null ? null : catalogImageUrl(itemBeingEdited, catalogProducts)
        }
        onDismiss={() => setItemBeingEdited(null)}
        onDelete={removeItem}
        onSave={(input) => editItem.mutate(input)}
      />
    </SafeAreaView>
  )
}

function AisleHeader({ title }: { title: string }) {
  return (
    <Text
      accessibilityRole="header"
      className="px-4 pb-1 pt-4 text-base font-semibold text-content dark:text-content-dark"
    >
      {title}
    </Text>
  )
}

function PurchasedHeader({
  title,
  count,
  expanded,
  onToggle,
}: {
  title: string
  count: number
  expanded: boolean
  onToggle: () => void
}) {
  const { t } = useTranslation()
  return (
    <Pressable
      onPress={onToggle}
      accessibilityRole="button"
      accessibilityLabel={t('items.sections.purchasedLabel', { count })}
      accessibilityState={{ expanded }}
      style={{ minHeight: minTouchTarget }}
      className="mt-3 flex-row items-center justify-between gap-3 px-4 py-2 active:opacity-70"
    >
      <Text className="flex-1 text-base font-semibold text-content dark:text-content-dark">
        {title}
      </Text>
      <Icon name={expanded ? 'expandLess' : 'expandMore'} color="textMuted" />
    </Pressable>
  )
}

function AllDoneNotice() {
  const { t } = useTranslation()
  return (
    <View
      accessible
      accessibilityLiveRegion="polite"
      accessibilityLabel={t('items.allDone')}
      className="flex-row items-center gap-2 py-2"
    >
      <Icon name="check" color="success" />
      <Text className="flex-1 text-base font-medium text-content dark:text-content-dark">
        {t('items.allDone')}
      </Text>
    </View>
  )
}
