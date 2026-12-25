import { useTranslation } from 'react-i18next'
import { Pressable, Text, View } from 'react-native'

import { Icon } from '@/shared/ui/Icon'
import { PickerDialog } from '@/shared/ui/PickerDialog'
import { minTouchTarget } from '@/theme'

import type { ItemCategory } from '../../domain/item-category'
import { ITEM_CATEGORIES } from '../../domain/item-category'

type CategoryPickerModalProps = {
  visible: boolean
  selectedCategory: ItemCategory
  onSelect: (category: ItemCategory) => void
  onDismiss: () => void
}

export function CategoryPickerModal({
  visible,
  selectedCategory,
  onSelect,
  onDismiss,
}: CategoryPickerModalProps) {
  const { t } = useTranslation()

  return (
    <PickerDialog
      visible={visible}
      title={t('items.categoryPicker.title')}
      onDismiss={onDismiss}
      closeLabel={t('common.close')}
    >
      <View>
        {ITEM_CATEGORIES.map(({ id, translationKey }) => {
          const selected = id === selectedCategory
          return (
            <Pressable
              key={id}
              onPress={() => {
                onSelect(id)
                onDismiss()
              }}
              accessibilityRole="button"
              accessibilityState={{ selected }}
              accessibilityLabel={t(translationKey)}
              style={{ minHeight: minTouchTarget }}
              className="flex-row items-center justify-between gap-3 border-b border-line py-2 active:opacity-70 dark:border-line-dark"
            >
              <Text
                className={`flex-1 text-base text-content dark:text-content-dark ${
                  selected ? 'font-semibold' : ''
                }`}
              >
                {t(translationKey)}
              </Text>
              {selected ? <Icon name="check" color="primary" /> : null}
            </Pressable>
          )
        })}
      </View>
    </PickerDialog>
  )
}
