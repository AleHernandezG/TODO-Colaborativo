import { act, renderHook } from '@testing-library/react-native'

import { supabasePresenceRepository } from '../../../data/supabase-presence-repository'
import { useOthersViewing } from '../../stores/viewers-store'
import { useViewers } from '../use-viewers'

jest.mock('../../../data/supabase-presence-repository', () => ({
  supabasePresenceRepository: { watch: jest.fn() },
}))

const watch = jest.mocked(supabasePresenceRepository.watch)

describe('useViewers', () => {
  it('comparte quién mira sin abrir otro canal y lo olvida al salir', async () => {
    const stop = jest.fn()
    watch.mockReturnValue(stop)
    const list = await renderHook(() => useViewers('home', 'Ana'))
    const members = await renderHook(() => useOthersViewing('home', 'Ana'))
    const other = await renderHook(() => useOthersViewing('work', 'Ana'))

    await act(async () => watch.mock.calls[0][1](['Ana', 'Bea']))

    expect(list.result.current).toEqual(['Bea'])
    expect(members.result.current).toEqual(['Bea'])
    expect(other.result.current).toEqual([])
    expect(watch).toHaveBeenCalledTimes(1)

    await list.unmount()
    expect(stop).toHaveBeenCalledTimes(1)
    expect(members.result.current).toEqual([])
  })
})
