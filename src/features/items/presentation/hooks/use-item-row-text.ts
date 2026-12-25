import { useTranslation } from 'react-i18next'

import type { IconName } from '@/shared/ui/Icon'

import type { Item } from '../../domain/item'

type ItemRowText = {
  label: string
  hint: string
  note?: { icon: IconName; text: string }
}

export function useItemRowText(item: Item, queued: boolean): ItemRowText {
  const { t } = useTranslation()
  const summary = t(item.isPurchased ? 'items.row.purchased' : 'items.row.pending', {
    name: item.name,
    quantity: item.quantity,
  })
  const hint = t(item.isPurchased ? 'items.row.uncheckHint' : 'items.row.checkHint')

  if (!queued) {
    return { label: summary, hint }
  }

  const text = t('items.row.queued')
  return { label: `${summary}. ${text}`, hint, note: { icon: 'hourglass', text } }
}
