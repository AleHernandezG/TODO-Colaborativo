import type { ReactNode } from 'react'
import { View } from 'react-native'

type AppHeaderProps = {
  title: ReactNode
  actions?: ReactNode
}

export function AppHeader({ title, actions }: AppHeaderProps) {
  return (
    <View className="flex-row items-center gap-3 border-b border-line py-2 pl-4 pr-2 dark:border-line-dark">
      <View className="flex-1">{title}</View>
      {actions ? <View className="flex-row items-center gap-3">{actions}</View> : null}
    </View>
  )
}
