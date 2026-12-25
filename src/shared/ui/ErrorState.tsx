import { Text, View } from 'react-native'

import { Button } from './Button'
import { Icon } from './Icon'

type ErrorStateProps = {
  message: string
  retryLabel: string
  onRetry: () => void
  retrying?: boolean
}

export function ErrorState({ message, retryLabel, onRetry, retrying = false }: ErrorStateProps) {
  return (
    <View className="flex-1 items-center justify-center gap-3 p-6">
      <Icon name="error" color="danger" />
      <Text
        accessibilityLiveRegion="polite"
        className="text-center text-base text-danger dark:text-danger-dark"
      >
        {message}
      </Text>
      <View className="items-center">
        <Button
          label={retryLabel}
          icon="refresh"
          onPress={onRetry}
          loading={retrying}
          variant="secondary"
          size="sm"
          fullWidth={false}
        />
      </View>
    </View>
  )
}
