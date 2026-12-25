import { memo } from 'react'

import { CheckboxMark } from '@/shared/ui/Checkbox'
import { ListRow } from '@/shared/ui/ListRow'

import type { Item } from '../../domain/item'
import { useItemRowText } from '../hooks/use-item-row-text'
import { ItemQuantity } from './ItemQuantity'

type ShoppingItemRowProps = {
  item: Item
  queued: boolean
  onToggle: () => void
}

function arePropsEqual(prev: ShoppingItemRowProps, next: ShoppingItemRowProps): boolean {
  return prev.item === next.item && prev.queued === next.queued
}

export const ShoppingItemRow = memo(function ShoppingItemRow({
  item,
  queued,
  onToggle,
}: ShoppingItemRowProps) {
  const { label, hint, note } = useItemRowText(item, queued)

  return (
    <ListRow
      title={item.name}
      struck={item.isPurchased}
      note={note}
      height="shopping"
      leading={<CheckboxMark checked={item.isPurchased} />}
      trailing={<ItemQuantity quantity={item.quantity} />}
      onPress={onToggle}
      accessibilityRole="checkbox"
      accessibilityLabel={label}
      accessibilityHint={hint}
      accessibilityState={{ checked: item.isPurchased }}
    />
  )
}, arePropsEqual)
