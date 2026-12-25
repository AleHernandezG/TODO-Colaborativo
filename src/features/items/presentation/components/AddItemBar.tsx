import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { View } from 'react-native'

import { IconButton } from '@/shared/ui/IconButton'
import { Input } from '@/shared/ui/Input'

import type { ItemCategory } from '../../domain/item-category'
import { inferItemCategory } from '../../domain/item-category'
import { isValidItemName, itemNameMaxLength, normalizeItemName } from '../../domain/item-name'
import { minQuantity } from '../../domain/quantity'

type AddItemBarProps = {
  onAdd: (input: {
    name: string
    quantity: number
    catalogProductId: string | null
    imageUri: string | null
    category: ItemCategory
  }) => void
}

export function AddItemBar({ onAdd }: AddItemBarProps) {
  const { t } = useTranslation()
  const [name, setName] = useState('')
  const canAdd = isValidItemName(normalizeItemName(name))

  const submit = () => {
    if (!canAdd) {
      return
    }
    onAdd({
      name,
      quantity: minQuantity,
      catalogProductId: null,
      imageUri: null,
      category: inferItemCategory(name),
    })
    setName('')
  }

  return (
    <View className="flex-row items-center gap-3 border-b border-line px-4 py-3 dark:border-line-dark">
      <View className="flex-1">
        <Input
          testID="add-item-name"
          label={t('items.add.label')}
          labelHidden
          placeholder={t('items.add.label')}
          value={name}
          onChangeText={setName}
          maxLength={itemNameMaxLength}
          returnKeyType="done"
          onSubmitEditing={submit}
        />
      </View>
      <IconButton
        icon="add"
        variant="primary"
        onPress={submit}
        disabled={!canAdd}
        accessibilityLabel={t('items.add.submit')}
        accessibilityHint={t('items.add.submitHint')}
      />
    </View>
  )
}
