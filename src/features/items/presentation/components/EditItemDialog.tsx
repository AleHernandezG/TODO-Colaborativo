import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Pressable, Text, View } from 'react-native'

import { Button } from '@/shared/ui/Button'
import { Dialog } from '@/shared/ui/Dialog'
import { Icon } from '@/shared/ui/Icon'
import { Input } from '@/shared/ui/Input'
import { QuantityStepper } from '@/shared/ui/QuantityStepper'
import { minTouchTarget } from '@/theme'

import type { ItemImageChange } from '../../domain/edit-item'
import type { Item } from '../../domain/item'
import type { ItemCategory } from '../../domain/item-category'
import { getCategoryMetadata } from '../../domain/item-category'
import { isValidItemName, itemNameMaxLength, normalizeItemName } from '../../domain/item-name'
import { usePickImage } from '../hooks/use-pick-image'
import { CategoryPickerModal } from './CategoryPickerModal'
import { ItemImage } from './ItemImage'

type EditItemDialogProps = {
  item: Item | null
  catalogImageUrl: string | null
  onDismiss: () => void
  onDelete: (item: Item) => void
  onSave: (input: {
    itemId: string
    name: string
    quantity: number
    image: ItemImageChange
    currentImagePath: string | null
    category: ItemCategory
  }) => void
}

const keepImage: ItemImageChange = { kind: 'keep' }

export function EditItemDialog({
  item,
  catalogImageUrl,
  onDismiss,
  onDelete,
  onSave,
}: EditItemDialogProps) {
  const { t } = useTranslation()
  const pickImage = usePickImage()
  const [name, setName] = useState('')
  const [quantity, setQuantity] = useState(1)
  const [image, setImage] = useState<ItemImageChange>(keepImage)
  const [category, setCategory] = useState<ItemCategory>('other')
  const [pickerVisible, setPickerVisible] = useState(false)

  useEffect(() => {
    if (item) {
      setName(item.name)
      setQuantity(item.quantity)
      setImage(keepImage)
      setCategory(item.category ?? 'other')
    }
  }, [item])

  const canSave = isValidItemName(normalizeItemName(name))
  const previewPath = image.kind === 'clear' ? null : (item?.imagePath ?? null)
  const previewLocalUri = image.kind === 'replace' ? image.uri : null
  const hasImage = previewPath !== null || previewLocalUri !== null
  const categoryName = t(getCategoryMetadata(category).translationKey)

  const pick = async (source: 'camera' | 'gallery') => {
    const uri = await pickImage(source)
    if (uri) {
      setImage({ kind: 'replace', uri })
    }
  }

  const save = () => {
    if (!item || !canSave) {
      return
    }
    onSave({
      itemId: item.id,
      name,
      quantity,
      image,
      currentImagePath: item.imagePath,
      category,
    })
    onDismiss()
  }

  const remove = () => {
    if (item) {
      onDelete(item)
      onDismiss()
    }
  }

  return (
    <>
      <Dialog
        visible={item !== null}
        title={t('items.edit.title')}
        onDismiss={onDismiss}
        confirmLabel={t('items.edit.submit')}
        onConfirm={save}
        confirmDisabled={!canSave}
        cancelLabel={t('common.cancel')}
      >
        <View className="gap-4">
          <Input
            label={t('items.edit.nameLabel')}
            value={name}
            onChangeText={setName}
            maxLength={itemNameMaxLength}
            returnKeyType="done"
            onSubmitEditing={save}
          />

          <View className="flex-row flex-wrap items-center justify-between gap-2">
            <Text className="text-base font-medium text-content dark:text-content-dark">
              {t('items.edit.quantityLabel')}
            </Text>
            <QuantityStepper
              value={quantity}
              onChange={setQuantity}
              decrementLabel={t('items.quantity.decrement')}
              incrementLabel={t('items.quantity.increment')}
              valueLabel={t('items.quantity.value', { count: quantity })}
            />
          </View>

          <View className="gap-2">
            <Text className="text-base font-medium text-content dark:text-content-dark">
              {t('items.edit.categoryLabel')}
            </Text>
            <Pressable
              onPress={() => setPickerVisible(true)}
              accessibilityRole="button"
              accessibilityLabel={t('items.categoryPicker.label', { category: categoryName })}
              accessibilityHint={t('items.categoryPicker.hint')}
              style={{ minHeight: minTouchTarget }}
              className="flex-row items-center justify-between gap-3 rounded-md border border-line-strong px-4 py-2 active:opacity-70 dark:border-line-strong-dark"
            >
              <Text className="flex-1 text-lg text-content dark:text-content-dark">
                {categoryName}
              </Text>
              <Icon name="expandMore" color="textMuted" />
            </Pressable>
          </View>

          <View className="gap-2">
            <Text className="text-base font-medium text-content dark:text-content-dark">
              {t('items.image.sectionLabel')}
            </Text>

            <View className="flex-row flex-wrap items-center gap-3">
              <ItemImage
                path={previewPath}
                localUri={previewLocalUri}
                catalogUrl={catalogImageUrl}
                name={name || t('items.image.sectionLabel')}
                size={96}
              />
              <View className="grow gap-3">
                <Button
                  label={t('items.image.camera')}
                  icon="photoCamera"
                  onPress={() => void pick('camera')}
                  variant="secondary"
                  size="sm"
                  accessibilityHint={t('items.image.cameraHint')}
                />
                <Button
                  label={t('items.image.gallery')}
                  icon="photoLibrary"
                  onPress={() => void pick('gallery')}
                  variant="secondary"
                  size="sm"
                  accessibilityHint={t('items.image.galleryHint')}
                />
              </View>
            </View>

            {hasImage ? (
              <Button
                label={t('items.image.remove')}
                icon="close"
                onPress={() => setImage({ kind: 'clear' })}
                variant="text"
                size="sm"
                accessibilityHint={t('items.image.removeHint')}
              />
            ) : null}
          </View>

          <View className="border-t border-line pt-4 dark:border-line-dark">
            <Button
              label={t('items.edit.delete')}
              icon="delete"
              onPress={remove}
              variant="danger"
              size="sm"
            />
          </View>
        </View>
      </Dialog>

      <CategoryPickerModal
        visible={pickerVisible}
        selectedCategory={category}
        onSelect={(cat) => setCategory(cat)}
        onDismiss={() => setPickerVisible(false)}
      />
    </>
  )
}
