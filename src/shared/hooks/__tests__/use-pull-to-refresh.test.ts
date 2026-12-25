import { act, renderHook } from '@testing-library/react-native'

import { usePullToRefresh } from '../use-pull-to-refresh'

describe('usePullToRefresh', () => {
  it('no enseña la rueda en una recarga que no pidió la persona', async () => {
    const { result } = await renderHook(() => usePullToRefresh(jest.fn(), true))

    expect(result.current.refreshing).toBe(false)
  })

  it('la enseña al tirar y la quita cuando acaba', async () => {
    let finish!: () => void
    const refetch = () => new Promise<void>((resolve) => (finish = resolve))
    const { result } = await renderHook(() => usePullToRefresh(refetch, true))

    await act(async () => result.current.onRefresh())
    expect(result.current.refreshing).toBe(true)

    await act(async () => finish())
    expect(result.current.refreshing).toBe(false)
  })
})
