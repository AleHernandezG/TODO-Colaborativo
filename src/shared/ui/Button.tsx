import { ActivityIndicator, Pressable, Text, View } from 'react-native'

import { minTouchTarget, type ThemeColors, usePalette } from '@/theme'

import { Icon, type IconName } from './Icon'

type ButtonProps = {
  label: string
  onPress: () => void
  icon?: IconName
  variant?: 'primary' | 'secondary' | 'danger' | 'text'
  size?: 'md' | 'sm'
  disabled?: boolean
  loading?: boolean
  loadingLabel?: string
  fullWidth?: boolean
  accessibilityLabel?: string
  accessibilityHint?: string
}

const container = {
  primary: 'bg-primary dark:bg-primary-dark',
  secondary:
    'bg-surface dark:bg-surface-dark border border-line-strong dark:border-line-strong-dark',
  danger: 'bg-surface dark:bg-surface-dark border border-danger dark:border-danger-dark',
  text: '',
}

const label = {
  primary: 'text-on-primary dark:text-on-primary-dark',
  secondary: 'text-content dark:text-content-dark',
  danger: 'text-danger dark:text-danger-dark',
  text: 'text-primary dark:text-primary-dark',
}

const ink: Record<keyof typeof container, keyof ThemeColors> = {
  primary: 'onPrimary',
  secondary: 'text',
  danger: 'danger',
  text: 'primary',
}

const padding = {
  md: 'px-6 py-3',
  sm: 'px-4 py-2',
}

const labelSize = {
  md: 'text-lg',
  sm: 'text-base',
}

export function Button({
  label: text,
  onPress,
  icon,
  variant = 'primary',
  size = 'md',
  disabled = false,
  loading = false,
  loadingLabel,
  fullWidth = true,
  accessibilityLabel,
  accessibilityHint,
}: ButtonProps) {
  const palette = usePalette()
  const blocked = disabled || loading

  return (
    <Pressable
      onPress={onPress}
      disabled={blocked}
      accessibilityRole="button"
      accessibilityLabel={loading && loadingLabel ? loadingLabel : (accessibilityLabel ?? text)}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled: blocked, busy: loading }}
      style={{ minHeight: minTouchTarget }}
      className={`${fullWidth ? 'w-full' : 'self-start'} items-center justify-center rounded-md ${
        padding[size]
      } ${container[variant]} ${blocked ? 'opacity-50' : 'active:opacity-80'}`}
    >
      {loading ? (
        <View className="flex-row items-center gap-2">
          <ActivityIndicator color={palette[ink[variant]]} />
          {loadingLabel ? (
            <Text
              className={`shrink text-center ${labelSize[size]} font-semibold ${label[variant]}`}
            >
              {loadingLabel}
            </Text>
          ) : null}
        </View>
      ) : (
        <View className="flex-row items-center justify-center gap-2">
          {icon ? <Icon name={icon} color={ink[variant]} /> : null}
          <Text className={`shrink text-center ${labelSize[size]} font-semibold ${label[variant]}`}>
            {text}
          </Text>
        </View>
      )}
    </Pressable>
  )
}
