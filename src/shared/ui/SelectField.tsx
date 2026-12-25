import { Pressable, Text, View } from 'react-native'

import { minTouchTarget } from '@/theme'

import { Icon } from './Icon'

type SelectFieldProps = {
  label: string
  value: string
  onPress: () => void
  accessibilityLabel: string
  accessibilityHint?: string
}

export function SelectField({
  label,
  value,
  onPress,
  accessibilityLabel,
  accessibilityHint,
}: SelectFieldProps) {
  return (
    <View className="gap-2">
      <Text
        accessibilityElementsHidden
        importantForAccessibility="no"
        className="text-base font-medium text-content dark:text-content-dark"
      >
        {label}
      </Text>

      <Pressable
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel}
        accessibilityHint={accessibilityHint}
        style={{ minHeight: minTouchTarget }}
        className="flex-row items-center gap-3 rounded-md border border-line-strong bg-surface px-4 py-2 active:opacity-70 dark:border-line-strong-dark dark:bg-surface-dark"
      >
        <Text className="flex-1 text-lg text-content dark:text-content-dark">{value}</Text>
        <Icon name="expandMore" color="textMuted" />
      </Pressable>
    </View>
  )
}
