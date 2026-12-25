import type { ReactNode } from 'react'
import { type AccessibilityProps, Pressable, Text, View } from 'react-native'

import { rowMinHeight, tabularNums } from '@/theme'

import { Icon, type IconName } from './Icon'

type ListRowProps = Pick<
  AccessibilityProps,
  | 'accessibilityRole'
  | 'accessibilityHint'
  | 'accessibilityState'
  | 'accessibilityActions'
  | 'onAccessibilityAction'
> & {
  title: string
  struck?: boolean
  note?: { icon: IconName; text: string }
  subtitle?: string
  leading?: ReactNode
  media?: ReactNode
  trailing?: ReactNode
  stacked?: boolean
  subtitleSize?: 'sm' | 'base'
  height?: keyof typeof rowMinHeight
  onPress?: () => void
  accessibilityLabel: string
}

export function ListRow({
  title,
  struck = false,
  note,
  subtitle,
  leading,
  media,
  trailing,
  stacked = false,
  subtitleSize = 'sm',
  height = 'default',
  onPress,
  accessibilityLabel,
  accessibilityRole = 'button',
  ...accessibility
}: ListRowProps) {
  const content = (
    <>
      {leading ? (
        <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          {leading}
        </View>
      ) : null}
      {media}

      <View className="flex-1 gap-1">
        <View {...(onPress ? {} : { accessible: true, accessibilityLabel })}>
          <Text
            className={`text-lg ${
              struck
                ? 'text-muted line-through dark:text-muted-dark'
                : 'text-content dark:text-content-dark'
            }`}
          >
            {title}
          </Text>
          {note ? (
            <View className="flex-row items-center gap-1">
              <Icon name={note.icon} color="textMuted" />
              <Text className="flex-1 text-sm text-muted dark:text-muted-dark">{note.text}</Text>
            </View>
          ) : null}
          {subtitle ? (
            <Text
              style={tabularNums}
              className={
                subtitleSize === 'base'
                  ? 'text-base text-content dark:text-content-dark'
                  : 'text-sm text-muted dark:text-muted-dark'
              }
            >
              {subtitle}
            </Text>
          ) : null}
        </View>
        {stacked ? trailing : null}
      </View>

      {trailing && !stacked ? <View>{trailing}</View> : null}
    </>
  )

  const style = { minHeight: rowMinHeight[height] }

  if (!onPress) {
    return (
      <View
        style={style}
        className="flex-row items-center gap-3 border-b border-line px-4 py-1 dark:border-line-dark"
      >
        {content}
      </View>
    )
  }

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole={accessibilityRole}
      accessibilityLabel={accessibilityLabel}
      {...accessibility}
      style={style}
      className="flex-row items-center gap-3 border-b border-line px-4 py-1 active:opacity-70 dark:border-line-dark"
    >
      {content}
    </Pressable>
  )
}
