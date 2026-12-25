import { Text, useWindowDimensions, View } from 'react-native'

const smallest = 40
const lineHeight = 24
const padding = 16

export function Avatar({ name }: { name: string }) {
  const { fontScale } = useWindowDimensions()
  const side = Math.max(smallest, lineHeight * fontScale + padding)
  const initial = [...name.trim()][0] ?? '?'

  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{ width: side, height: side }}
      className="items-center justify-center rounded-full border border-line bg-surface dark:border-line-dark dark:bg-surface-dark"
    >
      <Text className="text-base font-bold text-content dark:text-content-dark">
        {initial.toUpperCase()}
      </Text>
    </View>
  )
}
