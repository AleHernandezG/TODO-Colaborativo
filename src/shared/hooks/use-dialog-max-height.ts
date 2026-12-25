import { useWindowDimensions } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

const EDGE_GAP = 24

export function useDialogMaxHeight() {
  const { height } = useWindowDimensions()
  const { top, bottom } = useSafeAreaInsets()

  return height - top - bottom - EDGE_GAP * 2
}
