import { memo } from 'react'
import { useTranslation } from 'react-i18next'
import type { AccessibilityActionEvent } from 'react-native'
import Animated, { FadeIn, LinearTransition } from 'react-native-reanimated'

import { Checkbox } from '@/shared/ui/Checkbox'
import { ListRow } from '@/shared/ui/ListRow'

import type { Item } from '../../domain/item'
import { useItemRowText } from '../hooks/use-item-row-text'
import { ItemImage } from './ItemImage'
import { ItemQuantity } from './ItemQuantity'

type ItemRowProps = {
  item: Item
  queued: boolean
  uploadingImage: boolean
  catalogImageUrl: string | null
  onToggle: () => void
  onEdit: () => void
  onDelete: () => void
}

const appear = FadeIn.duration(180)
const reflow = LinearTransition.duration(180)

function arePropsEqual(prev: ItemRowProps, next: ItemRowProps): boolean {
  return (
    prev.item === next.item &&
    prev.queued === next.queued &&
    prev.uploadingImage === next.uploadingImage &&
    prev.catalogImageUrl === next.catalogImageUrl
  )
}

export const ItemRow = memo(function ItemRow({
  item,
  queued,
  uploadingImage,
  catalogImageUrl,
  onToggle,
  onEdit,
  onDelete,
}: ItemRowProps) {
  const { t } = useTranslation()
  const { label, hint, note } = useItemRowText(item, queued)
  const showsImage = uploadingImage || item.imagePath !== null || catalogImageUrl !== null

  const runAction = ({ nativeEvent }: AccessibilityActionEvent) => {
    switch (nativeEvent.actionName) {
      case 'activate':
        return onToggle()
      case 'edit':
        return onEdit()
      case 'delete':
        return onDelete()
    }
  }

  return (
    <Animated.View entering={appear} layout={reflow}>
      <ListRow
        title={item.name}
        struck={item.isPurchased}
        note={note}
        leading={
          <Checkbox
            checked={item.isPurchased}
            onToggle={onToggle}
            accessibilityLabel={t(item.isPurchased ? 'items.markPending' : 'items.markPurchased', {
              name: item.name,
            })}
          />
        }
        media={
          showsImage ? (
            <ItemImage
              path={item.imagePath}
              catalogUrl={catalogImageUrl}
              name={item.name}
              size={44}
              uploading={uploadingImage}
              decorative
            />
          ) : null
        }
        trailing={<ItemQuantity quantity={item.quantity} />}
        onPress={onEdit}
        accessibilityRole="checkbox"
        accessibilityLabel={label}
        accessibilityHint={hint}
        accessibilityState={{ checked: item.isPurchased }}
        accessibilityActions={[
          { name: 'activate' },
          { name: 'edit', label: t('items.row.edit') },
          { name: 'delete', label: t('items.row.delete') },
        ]}
        onAccessibilityAction={runAction}
      />
    </Animated.View>
  )
}, arePropsEqual)
