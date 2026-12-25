import { renderHook } from '@testing-library/react-native'

import { useDialogMaxHeight } from '../use-dialog-max-height'

jest.mock('react-native/Libraries/Utilities/useWindowDimensions', () => ({
  __esModule: true,
  default: () => ({ width: 411, height: 914, scale: 2.625, fontScale: 2 }),
}))

jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 52, bottom: 24, left: 0, right: 0 }),
}))

it('deja libres las barras del sistema y un margen arriba y abajo', async () => {
  const { result } = await renderHook(() => useDialogMaxHeight())

  expect(result.current).toBe(790)
})
