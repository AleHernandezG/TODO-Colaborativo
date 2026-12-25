import { Text, View } from 'react-native'

import { Button } from './Button'
import type { IconName } from './Icon'

type EmptyStateProps = {
  title?: string
  message: string
  action?: { label: string; onPress: () => void; icon?: IconName; accessibilityHint?: string }
}

export function EmptyState({ title, message, action }: EmptyStateProps) {
  return (
    <View className="flex-1 items-center justify-center gap-3 p-6">
      {title ? (
        <Text
          accessibilityRole="header"
          className="text-center text-xl font-bold text-content dark:text-content-dark"
        >
          {title}
        </Text>
      ) : null}
      <Text className="text-center text-base text-muted dark:text-muted-dark">{message}</Text>
      {action ? (
        <View className="items-center">
          <Button
            label={action.label}
            icon={action.icon}
            onPress={action.onPress}
            accessibilityHint={action.accessibilityHint}
            variant="secondary"
            size="sm"
            fullWidth={false}
          />
        </View>
      ) : null}
    </View>
  )
}
