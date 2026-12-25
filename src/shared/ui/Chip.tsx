import { Pressable, Text } from 'react-native'

import { minTouchTarget } from '@/theme'

import { Icon } from './Icon'

type ChipProps = {
  label: string
  selected: boolean
  onPress: () => void
  accessibilityLabel?: string
  accessibilityHint?: string
}

export function Chip({
  label,
  selected,
  onPress,
  accessibilityLabel = label,
  accessibilityHint,
}: ChipProps) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ selected }}
      style={{ minHeight: minTouchTarget }}
      className={`flex-row items-center justify-center gap-2 rounded-full border px-4 py-2 active:opacity-70 ${
        selected
          ? 'border-primary bg-primary dark:border-primary-dark dark:bg-primary-dark'
          : 'border-line-strong dark:border-line-strong-dark'
      }`}
    >
      {selected ? <Icon name="check" color="onPrimary" /> : null}
      <Text
        className={`shrink text-base font-medium ${
          selected
            ? 'text-on-primary dark:text-on-primary-dark'
            : 'text-content dark:text-content-dark'
        }`}
      >
        {label}
      </Text>
    </Pressable>
  )
}
