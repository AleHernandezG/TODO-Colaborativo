import { SymbolView, type SymbolViewProps } from 'expo-symbols'
import { Platform, useWindowDimensions, View } from 'react-native'

import { iconSize, type ThemeColors, usePalette } from '@/theme'

const symbols = {
  back: { android: 'arrow_back', ios: 'chevron.left' },
  cloudOff: { android: 'cloud_off', ios: 'icloud.slash' },
  error: { android: 'error', ios: 'exclamationmark.circle' },
  expandMore: { android: 'expand_more', ios: 'chevron.down' },
  group: { android: 'group', ios: 'person.2' },
  pdf: { android: 'picture_as_pdf', ios: 'doc.richtext' },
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
