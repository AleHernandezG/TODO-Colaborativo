import { Redirect, useRouter } from 'expo-router'
import { useCallback, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { ActivityIndicator, Pressable, RefreshControl, SectionList, Text, View } from 'react-native'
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
import { useFailureMessage } from '@/shared/hooks/use-failure-message'
import { BuildTag } from '@/shared/ui/BuildTag'
import { Button } from '@/shared/ui/Button'
import { IconButton } from '@/shared/ui/IconButton'
import { StatusStrip } from '@/shared/ui/StatusStrip'
import { usePalette } from '@/theme'

import type { Item } from '../../domain/item'
import { groupItemsByAisle } from '../../domain/item-category'
import { catalogImageProductIds, itemImageSource } from '../../domain/item-image-source'
import { AddItemBar } from '../components/AddItemBar'
import { EditItemDialog } from '../components/EditItemDialog'
import { ItemRow } from '../components/ItemRow'
import { useAddItem } from '../hooks/use-add-item'
import { useDeleteItem } from '../hooks/use-delete-item'
import { useEditItem } from '../hooks/use-edit-item'
import { useExportListPdf } from '../hooks/use-export-list-pdf'
import { useItems } from '../hooks/use-items'
import { useItemsRealtime } from '../hooks/use-items-realtime'
import { useTogglePurchased } from '../hooks/use-toggle-purchased'

type Section = { title: string; data: Item[] }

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
  const palette = usePalette()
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
  const failureMessage = useFailureMessage()
  const addItem = useAddItem(community.id)
  const togglePurchased = useTogglePurchased(community.id)
  const editItem = useEditItem(community.id)
  const removeItem = useDeleteItem(community.id)
  const [itemBeingEdited, setItemBeingEdited] = useState<Item | null>(null)
  const [groupByAisle, setGroupByAisle] = useState(false)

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
  const viewers = useViewers(community.id, username)
  const { exportPdf, isExporting } = useExportListPdf({
    communityName: community.name,
    items,
  })

  const catalogIds = useMemo(() => catalogImageProductIds(items ?? []), [items])
  const catalogProducts = useCatalogProducts(catalogIds)

  const { sections, allDone } = useMemo(() => {
    const all = items ?? []
    const pending = all.filter((item) => !item.isPurchased)
    const purchased = all.filter((item) => item.isPurchased)
    const result: Section[] = []

    if (groupByAisle) {
      const aisleGroups = groupItemsByAisle(pending)
      for (const group of aisleGroups) {
        result.push({
          title: `${group.metadata.icon} ${t(group.metadata.translationKey)} (${group.items.length})`,
          data: group.items,
        })
      }
    } else if (pending.length > 0) {
      result.push({ title: t('items.sections.pending'), data: pending })
    }

    if (purchased.length > 0) {
      result.push({
        title: `${t('items.sections.purchased')} (${purchased.length})`,
        data: purchased,
      })
    }

    return { sections: result, allDone: all.length > 0 && pending.length === 0 }
  }, [items, groupByAisle, t])

  const renderItem = useCallback(
    ({ item }: { item: Item }) => (
      <ItemRow
        item={item}
        uploadingImage={item.id === uploadingImageItemId}
        catalogImageUrl={catalogImageUrl(item, catalogProducts)}
        onToggle={() => togglePurchased.mutate(item)}
        onEdit={() => setItemBeingEdited(item)}
        onDelete={() => removeItem(item)}
      />
    ),
    [uploadingImageItemId, catalogProducts, togglePurchased, removeItem],
  )

  const loadErrorMessage = useMemo(
    () => (isError ? failureMessage(error, t('items.loadError')) : ''),
    [isError, error, failureMessage, t],
  )

  return (
    <SafeAreaView
      edges={['top', 'left', 'right']}
      className="flex-1 bg-background dark:bg-background-dark"
    >
      <CommunityHeader
        active={membership}
        action={
          <IconButton
            icon="pdf"
            onPress={() => void exportPdf()}
            loading={isExporting}
            disabled={isLoading || (items?.length ?? 0) === 0}
            accessibilityLabel={t('items.pdf.share')}
            accessibilityHint={t('items.pdf.buttonHint')}
          />
        }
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
        renderSectionHeader={({ section }) => (
          <Text
            accessibilityRole="header"
            className="pt-2 text-sm font-semibold uppercase text-muted dark:text-muted-dark"
          >
            {section.title}
          </Text>
        )}
        contentContainerStyle={{ gap: 8, flexGrow: 1, paddingHorizontal: 24, paddingVertical: 24 }}
        keyboardShouldPersistTaps="handled"
        refreshControl={
          <RefreshControl refreshing={isFetching && !isLoading} onRefresh={() => void refetch()} />
        }
        ListHeaderComponent={
          <View className="gap-4 pb-2">
            {connection.status === 'offline' ? null : <ViewersLine names={viewers} />}

            <AddItemBar onAdd={(input) => addItem.mutate(input)} />

            <PinReminderCard communityId={community.id} username={username} />

            {/* Selector de agrupación por pasillos o vista estándar */}
            {(items?.length ?? 0) > 0 && (
              <View className="flex-row items-center justify-between pt-1">
                <Text className="text-xs font-semibold uppercase tracking-wider text-muted dark:text-muted-dark">
                  {t('items.grouping.label')}
                </Text>
                <View className="flex-row items-center rounded-lg border border-line bg-surface p-0.5 dark:border-line-dark dark:bg-surface-dark">
                  <Pressable
                    onPress={() => setGroupByAisle(false)}
                    accessibilityRole="button"
                    accessibilityState={{ selected: !groupByAisle }}
                    style={{
                      paddingHorizontal: 12,
                      paddingVertical: 6,
                      borderRadius: 6,
                      backgroundColor: !groupByAisle ? palette.primary : 'transparent',
                    }}
                  >
                    <Text
                      style={{
                        fontSize: 12,
                        fontWeight: '600',
                        color: !groupByAisle ? palette.onPrimary : palette.textMuted,
                      }}
                    >
                      {t('items.grouping.standard')}
                    </Text>
                  </Pressable>
                  <Pressable
                    onPress={() => setGroupByAisle(true)}
                    accessibilityRole="button"
                    accessibilityState={{ selected: groupByAisle }}
                    style={{
                      paddingHorizontal: 12,
                      paddingVertical: 6,
                      borderRadius: 6,
                      backgroundColor: groupByAisle ? palette.primary : 'transparent',
                    }}
                  >
                    <Text
                      style={{
                        fontSize: 12,
                        fontWeight: '600',
                        color: groupByAisle ? palette.onPrimary : palette.textMuted,
                      }}
                    >
                      {t('items.grouping.byAisle')}
                    </Text>
                  </Pressable>
                </View>
              </View>
            )}

            {allDone ? <AllDoneBanner /> : null}
          </View>
        }
        ListEmptyComponent={
          isLoading ? (
            <LoadingList />
          ) : isPaused ? (
            <NoCachedList />
          ) : isError ? (
            <ListError message={loadErrorMessage} onRetry={() => void refetch()} />
          ) : (
            <EmptyList />
          )
        }
        ListFooterComponent={
          <View className="mt-2 gap-4">
            <Button
              label={t('items.shoppingMode.button')}
              onPress={() => router.push('/shopping-mode')}
              variant="secondary"
              accessibilityHint={t('items.shoppingMode.buttonHint')}
            />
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
        onSave={(input) => editItem.mutate(input)}
      />
    </SafeAreaView>
  )
}

function AllDoneBanner() {
  const { t } = useTranslation()
  return (
    <View
      accessible
      accessibilityLiveRegion="polite"
      accessibilityLabel={t('items.allDone')}
      className="flex-row items-center gap-2 rounded-md bg-surface px-3 py-2 dark:bg-surface-dark"
    >
      <Text className="text-base">🎉</Text>
      <Text className="flex-1 text-sm font-medium text-content dark:text-content-dark">
        {t('items.allDone')}
      </Text>
    </View>
  )
}

function LoadingList() {
  const { t } = useTranslation()
  return (
    <View
      accessible
      accessibilityLabel={t('items.loading')}
      className="flex-1 items-center justify-center gap-3 py-10"
    >
      <ActivityIndicator size="large" />
      <Text className="text-base text-muted dark:text-muted-dark">{t('items.loading')}</Text>
    </View>
  )
}

function EmptyList() {
  const { t } = useTranslation()
  return (
    <View accessible className="flex-1 items-center justify-center gap-2 py-10">
      <Text className="text-5xl">🛒</Text>
      <Text
        accessibilityRole="header"
        className="text-center text-lg font-semibold text-content dark:text-content-dark"
      >
        {t('items.emptyTitle')}
      </Text>
      <Text className="text-center text-base text-muted dark:text-muted-dark">
        {t('items.empty')}
      </Text>
    </View>
  )
}

function NoCachedList() {
  const { t } = useTranslation()
  return (
    <View accessible className="flex-1 items-center justify-center gap-2 py-10">
      <Text className="text-5xl">☁</Text>
      <Text className="text-center text-base text-muted dark:text-muted-dark">
        {t('list.offline.noList')}
      </Text>
    </View>
  )
}

function ListError({ message, onRetry }: { message: string; onRetry: () => void }) {
  const { t } = useTranslation()
  return (
    <View className="flex-1 items-center justify-center gap-4 py-10">
      <Text
        accessibilityLiveRegion="polite"
        className="text-center text-base text-muted dark:text-muted-dark"
      >
        {message}
      </Text>
      <Button label={t('common.retry')} onPress={onRetry} variant="secondary" />
    </View>
  )
}
