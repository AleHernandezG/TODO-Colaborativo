import { SymbolView, type SymbolViewProps } from 'expo-symbols'
import { Platform, useWindowDimensions, View } from 'react-native'

import { iconSize, type ThemeColors, usePalette } from '@/theme'

const symbols = {
  add: { android: 'add', ios: 'plus' },
  back: { android: 'arrow_back', ios: 'chevron.left' },
  check: { android: 'check', ios: 'checkmark' },
  close: { android: 'close', ios: 'xmark' },
  cloudOff: { android: 'cloud_off', ios: 'icloud.slash' },
  copy: { android: 'content_copy', ios: 'doc.on.doc' },
  delete: { android: 'delete', ios: 'trash' },
  edit: { android: 'edit', ios: 'pencil' },
  error: { android: 'error', ios: 'exclamationmark.circle' },
  expandLess: { android: 'expand_less', ios: 'chevron.up' },
  expandMore: { android: 'expand_more', ios: 'chevron.down' },
  group: { android: 'group', ios: 'person.2' },
  history: { android: 'history', ios: 'clock.arrow.circlepath' },
  hourglass: { android: 'hourglass_top', ios: 'hourglass' },
  lockReset: { android: 'lock_reset', ios: 'lock.rotation' },
  more: { android: 'more_vert', ios: 'ellipsis' },
  pdf: { android: 'picture_as_pdf', ios: 'doc.richtext' },
  personAdd: { android: 'person_add', ios: 'person.badge.plus' },
  personRemove: { android: 'person_remove', ios: 'person.badge.minus' },
  photoCamera: { android: 'photo_camera', ios: 'camera' },
  photoLibrary: { android: 'photo_library', ios: 'photo.on.rectangle' },
  receipt: { android: 'receipt_long', ios: 'doc.text' },
  refresh: { android: 'refresh', ios: 'arrow.clockwise' },
  remove: { android: 'remove', ios: 'minus' },
  settlement: { android: 'sync_alt', ios: 'arrow.left.arrow.right' },
  share: { android: 'share', ios: 'square.and.arrow.up' },
  shieldPerson: { android: 'shield_person', ios: 'person.badge.shield.checkmark' },
  shoppingCart: { android: 'shopping_cart', ios: 'cart' },
  sync: { android: 'sync', ios: 'arrow.triangle.2.circlepath' },
} satisfies Record<string, SymbolViewProps['name']>

export type IconName = keyof typeof symbols

type IconProps = {
  name: IconName
  color?: keyof ThemeColors
}

export function Icon({ name, color = 'text' }: IconProps) {
  const palette = usePalette()
  const { fontScale } = useWindowDimensions()
  const size = Platform.OS === 'android' ? iconSize / fontScale : iconSize

  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{ width: iconSize, height: iconSize }}
      className="items-center justify-center"
    >
      <SymbolView
        name={symbols[name]}
        size={size}
        tintColor={palette[color]}
        style={{ width: iconSize, height: iconSize }}
      />
    </View>
  )
}
