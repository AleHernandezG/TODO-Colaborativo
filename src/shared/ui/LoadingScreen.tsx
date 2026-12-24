import { ActivityIndicator, View } from 'react-native'

import { usePalette } from '@/theme'

export function LoadingScreen({ label }: { label: string }) {
  const palette = usePalette()

  return (
    <View
      accessible
      accessibilityLabel={label}
      className="flex-1 items-center justify-center bg-background dark:bg-background-dark"
    >
      <ActivityIndicator size="large" color={palette.primary} />
    </View>
  )
}
