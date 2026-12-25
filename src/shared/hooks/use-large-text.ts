import { useWindowDimensions } from 'react-native'

const largeTextScale = 1.3

export function useLargeText(): boolean {
  return useWindowDimensions().fontScale >= largeTextScale
}
