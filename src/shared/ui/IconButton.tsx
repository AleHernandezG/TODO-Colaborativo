import { ActivityIndicator, Pressable } from 'react-native'

import { minTouchTarget, type ThemeColors, usePalette } from '@/theme'

import { Icon, type IconName } from './Icon'

type IconButtonProps = {
  icon: IconName
  onPress: () => void
  accessibilityLabel: string
  accessibilityHint?: string
  color?: keyof ThemeColors
  variant?: 'plain' | 'primary'
  disabled?: boolean
  loading?: boolean
}

export function IconButton({
  icon,
  onPress,
  accessibilityLabel,
  accessibilityHint,
  variant = 'plain',
  color = variant === 'primary' ? 'onPrimary' : 'text',
  disabled = false,
  loading = false,
}: IconButtonProps) {
  const palette = usePalette()
  const blocked = disabled || loading

  return (
    <Pressable
      onPress={onPress}
      disabled={blocked}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled: blocked, busy: loading }}
      style={{ width: minTouchTarget, height: minTouchTarget }}
      className={`items-center justify-center ${
        variant === 'primary' ? 'rounded-md bg-primary dark:bg-primary-dark' : 'rounded-full'
      } ${blocked ? 'opacity-50' : 'active:opacity-70'}`}
    >
      {loading ? <ActivityIndicator color={palette[color]} /> : <Icon name={icon} color={color} />}
    </Pressable>
  )
}
