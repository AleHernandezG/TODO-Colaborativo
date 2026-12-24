import { act, renderHook } from '@testing-library/react-native'

import { ServerError } from '../../lib/errors'
import { OfflineError } from '../../lib/network'
import {
  type ChannelStatus,
  checkingAfterMs,
  unreachableAfterMs,
  useConnectionState,
} from '../use-connection-state'

let mockOnline = true
let mockForeground: () => void = () => undefined

jest.mock('../use-sync-status', () => ({
  useSyncStatus: () => ({ online: mockOnline, pendingChanges: 0 }),
}))

jest.mock('../use-app-foreground', () => ({
  useAppForeground: (callback: () => void) => {
    mockForeground = callback
  },
}))

type Props = { channel: ChannelStatus; loading?: boolean; loadError: unknown }

function start(initialProps: Props) {
  return renderHook(
    ({ loading = false, ...props }: Props) => useConnectionState({ ...props, loading }),
    {
      initialProps,
    },
  )
}

function wait(ms: number) {
  return act(async () => {
    jest.advanceTimersByTime(ms)
  })
}

describe('useConnectionState', () => {
  beforeEach(() => {
    jest.useFakeTimers()
    mockOnline = true
  })

  afterEach(() => {
    jest.useRealTimers()
  })

  it('no dice nada con el canal conectado, por mucho que pase', async () => {
    const { result } = await start({ channel: 'connected', loadError: null })
    await wait(unreachableAfterMs * 2)

    expect(result.current).toEqual({ status: 'ok', code: null })
  })

  it('sin red lo dice al momento', async () => {
    mockOnline = false
    const { result } = await start({ channel: 'connecting', loadError: new OfflineError() })

    expect(result.current).toEqual({ status: 'offline', code: null })
  })

  it('pasa por comprobando y acaba avisando de que el canal no llega', async () => {
    const { result } = await start({ channel: 'connecting', loadError: null })
    expect(result.current.status).toBe('ok')

    await wait(checkingAfterMs)
    expect(result.current).toEqual({ status: 'checking', code: null })

    await wait(unreachableAfterMs - checkingAfterMs)
    expect(result.current).toEqual({ status: 'channelDown', code: 'realtime' })
  })

  it('que el canal pase de conectando a caído no reinicia la cuenta', async () => {
    const { result, rerender } = await start({ channel: 'connecting', loadError: null })
    await wait(unreachableAfterMs - 1000)
    await rerender({ channel: 'disconnected', loadError: null })
    await wait(1000)

    expect(result.current.status).toBe('channelDown')
  })

  it('al conectar se quita, y si vuelve a caerse empieza de cero', async () => {
    const { result, rerender } = await start({ channel: 'disconnected', loadError: null })
    await wait(unreachableAfterMs)
    await rerender({ channel: 'connected', loadError: null })
    expect(result.current.status).toBe('ok')

    await rerender({ channel: 'disconnected', loadError: null })
    expect(result.current.status).toBe('ok')
  })

  it('volver a primer plano da otro margen antes de avisar', async () => {
    const { result } = await start({ channel: 'disconnected', loadError: null })
    await wait(unreachableAfterMs)
    await act(async () => mockForeground())

    expect(result.current.status).toBe('ok')
  })

  it('si la carga tampoco llega, el servidor es inalcanzable y lleva su código', async () => {
    const { result } = await start({
      channel: 'disconnected',
      loadError: new ServerError('items.select', 'Network request failed'),
    })
    await wait(unreachableAfterMs)

    expect(result.current).toEqual({ status: 'unreachable', code: 'unreachable' })
  })

  it('un rechazo del servidor no es un problema de conexión', async () => {
    const { result } = await start({
      channel: 'connected',
      loadError: new ServerError('items.select', 'permission denied', '42501'),
    })
    await wait(unreachableAfterMs)

    expect(result.current.status).toBe('ok')
  })

  it('una carga que pasa del tiempo de espera cuenta como servidor inalcanzable', async () => {
    const { result, rerender } = await start({
      channel: 'connected',
      loading: true,
      loadError: null,
    })
    await wait(checkingAfterMs)
    expect(result.current).toEqual({ status: 'checking', code: null })

    await wait(unreachableAfterMs - checkingAfterMs)
    expect(result.current).toEqual({ status: 'unreachable', code: 'timeout' })

    await rerender({ channel: 'connected', loading: false, loadError: null })
    expect(result.current).toEqual({ status: 'ok', code: null })
  })

  it('refrescar con el canal caído no acusa al servidor antes de tiempo', async () => {
    const { result, rerender } = await start({ channel: 'disconnected', loadError: null })
    await wait(unreachableAfterMs)
    await rerender({ channel: 'disconnected', loading: true, loadError: null })

    expect(result.current.status).toBe('channelDown')
  })
})
