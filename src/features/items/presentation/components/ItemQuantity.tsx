import { Text } from 'react-native'

import { tabularNums } from '@/theme'

export function ItemQuantity({ quantity }: { quantity: number }) {
  if (quantity <= 1) {
    return null
  }

  return (
    <Text style={tabularNums} className="text-base font-medium text-muted dark:text-muted-dark">
      ×{quantity}
    </Text>
  )
}
