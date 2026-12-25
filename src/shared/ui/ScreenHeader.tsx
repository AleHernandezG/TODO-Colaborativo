import type { ReactNode } from 'react'
import { Text, View } from 'react-native'

import { IconButton } from './IconButton'

type ScreenHeaderProps = {
  title: string
  onBack: () => void
  backLabel: string
  backIcon?: 'back' | 'close'
  right?: ReactNode
}

export function ScreenHeader({
  title,
  onBack,
  backLabel,
  backIcon = 'back',
  right,
}: ScreenHeaderProps) {
  return (
    <View className="flex-row items-center gap-1 border-b border-line px-2 py-2 dark:border-line-dark">
      <IconButton icon={backIcon} color="primary" onPress={onBack} accessibilityLabel={backLabel} />

      <Text
        accessibilityRole="header"
        numberOfLines={2}
        className="flex-1 text-xl font-bold text-content dark:text-content-dark"
      >
        {title}
      </Text>

      {right}
    </View>
  )
}
