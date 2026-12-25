import { ActivityIndicator, Text, View } from 'react-native'

import { usePalette } from '@/theme'

export function LoadingState({ label }: { label: string }) {
  const palette = usePalette()

  return (
    <View
      accessible
      accessibilityLabel={label}
      accessibilityState={{ busy: true }}
      className="flex-1 items-center justify-center gap-3 p-6"
    >
      <ActivityIndicator size="large" color={palette.textMuted} />
      <Text className="text-base text-muted dark:text-muted-dark">{label}</Text>
    </View>
  )
}
