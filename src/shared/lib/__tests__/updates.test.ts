import type { QueryClient } from '@tanstack/react-query'

const mockUpdates = {
  __esModule: true,
  isEnabled: true,
  isEmergencyLaunch: false,
  emergencyLaunchReason: null as string | null,
  checkForUpdateAsync: jest.fn(),
  fetchUpdateAsync: jest.fn(),
  reloadAsync: jest.fn(),
  useUpdates: jest.fn(),
}
const mockCaptureError = jest.fn()
const mockFlush = jest.fn()
const mockAssertOnline = jest.fn()

jest.mock('expo-updates', () => mockUpdates)
jest.mock('../observability', () => ({
  captureError: (...args: unknown[]) => mockCaptureError(...args),
}))
jest.mock('../mutation-queue', () => ({ flushMutationQueue: () => mockFlush() }))
jest.mock('../network', () => ({
  OfflineError: class OfflineError extends Error {},
  assertOnline: () => mockAssertOnline(),
}))
jest.mock('../query-client', () => {
  const { QueryClient: Client } = jest.requireActual('@tanstack/react-query')
  return { queryClient: new Client({ defaultOptions: { mutations: { gcTime: Infinity } } }) }
})

type UpdatesModule = typeof import('../updates')

let updates: UpdatesModule
let client: QueryClient
const globals = globalThis as unknown as { __DEV__: boolean }

function load() {
  jest.resetModules()
  updates = jest.requireActual('../updates')
  client = jest.requireMock('../query-client').queryClient
}

beforeEach(() => {
  jest.resetAllMocks()
  jest.useFakeTimers()
  globals.__DEV__ = false
  mockUpdates.isEnabled = true
  mockUpdates.isEmergencyLaunch = false
  mockUpdates.checkForUpdateAsync.mockResolvedValue({ isAvailable: false })
  mockFlush.mockResolvedValue(true)
  load()
})

afterEach(() => {
  globals.__DEV__ = true
  client.clear()
  jest.useRealTimers()
})

describe('checkForUpdate', () => {
  it('descarga el update que encuentra', async () => {
    mockUpdates.checkForUpdateAsync.mockResolvedValue({ isAvailable: true })
    await updates.checkForUpdate()
    expect(mockUpdates.fetchUpdateAsync).toHaveBeenCalledTimes(1)
  })

  it('descarga también la vuelta al bundle del APK', async () => {
    mockUpdates.checkForUpdateAsync.mockResolvedValue({
      isAvailable: false,
      isRollBackToEmbedded: true,
    })
    await updates.checkForUpdate()
    expect(mockUpdates.fetchUpdateAsync).toHaveBeenCalledTimes(1)
  })

  it('no vuelve a preguntar hasta pasados 30 minutos', async () => {
    await updates.checkForUpdate()
    jest.advanceTimersByTime(updates.minCheckIntervalMs - 1)
    await updates.checkForUpdate()
    expect(mockUpdates.checkForUpdateAsync).toHaveBeenCalledTimes(1)

    jest.advanceTimersByTime(1)
    await updates.checkForUpdate()
    expect(mockUpdates.checkForUpdateAsync).toHaveBeenCalledTimes(2)
  })

  it('un fallo no gasta los 30 minutos y se registra una vez por arranque', async () => {
    mockUpdates.checkForUpdateAsync.mockRejectedValue(new Error('caído'))
    await updates.checkForUpdate()
    await updates.checkForUpdate()
    expect(mockUpdates.checkForUpdateAsync).toHaveBeenCalledTimes(2)
    expect(mockCaptureError).toHaveBeenCalledTimes(1)
  })

  it('sin red no pregunta ni registra nada', async () => {
    const { OfflineError } = jest.requireMock('../network')
    mockAssertOnline.mockRejectedValue(new OfflineError())
    await updates.checkForUpdate()
    expect(mockUpdates.checkForUpdateAsync).not.toHaveBeenCalled()
    expect(mockCaptureError).not.toHaveBeenCalled()
  })

  it('no hace nada en desarrollo ni con los updates apagados', async () => {
    globals.__DEV__ = true
    await updates.checkForUpdate()
    globals.__DEV__ = false
    mockUpdates.isEnabled = false
    await updates.checkForUpdate()
    expect(mockUpdates.checkForUpdateAsync).not.toHaveBeenCalled()
  })
})

describe('applyUpdate', () => {
  function sendMutation(networkMode: 'always' | 'online' = 'always') {
    let finish: () => void = () => undefined
    const mutation = client.getMutationCache().build(client, {
      networkMode,
      mutationFn: () => new Promise<void>((resolve) => (finish = resolve)),
    })
    void mutation.execute(undefined)
    return () => finish()
  }

  it('guarda la cola antes de reiniciar', async () => {
    const order: string[] = []
    mockFlush.mockImplementation(async () => {
      order.push('flush')
      return true
    })
    mockUpdates.reloadAsync.mockImplementation(async () => {
      order.push('reload')
    })
    await expect(updates.applyUpdate()).resolves.toBe('reloading')
    expect(order).toEqual(['flush', 'reload'])
  })

  it('espera a que termine una escritura en vuelo', async () => {
    const finish = sendMutation()
    const result = updates.applyUpdate()
    await jest.advanceTimersByTimeAsync(500)
    expect(mockUpdates.reloadAsync).not.toHaveBeenCalled()

    finish()
    await jest.advanceTimersByTimeAsync(200)
    await expect(result).resolves.toBe('reloading')
  })

  it('una escritura que sigue en pausa no lo frena', async () => {
    const { onlineManager } = jest.requireActual('@tanstack/react-query')
    onlineManager.setOnline(false)
    sendMutation('online')
    onlineManager.setOnline(true)
    await expect(updates.applyUpdate()).resolves.toBe('reloading')
  })

  it('espera al borrado con «Deshacer» abierto', async () => {
    let waiting = true
    updates.registerDeferredWork(() => waiting)
    const result = updates.applyUpdate()
    await jest.advanceTimersByTimeAsync(5000)
    expect(mockUpdates.reloadAsync).not.toHaveBeenCalled()

    waiting = false
    await jest.advanceTimersByTimeAsync(200)
    await expect(result).resolves.toBe('reloading')
  })

  it('si se cae la red mientras espera, no reinicia', async () => {
    const { onlineManager } = jest.requireActual('@tanstack/react-query')
    updates.registerDeferredWork(() => true)
    const result = updates.applyUpdate()
    await jest.advanceTimersByTimeAsync(400)
    onlineManager.setOnline(false)
    await jest.advanceTimersByTimeAsync(200)
    onlineManager.setOnline(true)
    await expect(result).resolves.toBe('offline')
    expect(mockUpdates.reloadAsync).not.toHaveBeenCalled()
  })

  it('a los 10 segundos desiste sin reiniciar', async () => {
    updates.registerDeferredWork(() => true)
    const result = updates.applyUpdate()
    await jest.advanceTimersByTimeAsync(updates.settleTimeoutMs + 200)
    await expect(result).resolves.toBe('busy')
    expect(mockUpdates.reloadAsync).not.toHaveBeenCalled()
  })

  it('no reinicia si la cola no se pudo guardar', async () => {
    mockFlush.mockResolvedValue(false)
    await expect(updates.applyUpdate()).resolves.toBe('failed')
    expect(mockUpdates.reloadAsync).not.toHaveBeenCalled()
  })

  it('registra el fallo al reiniciar', async () => {
    mockUpdates.reloadAsync.mockRejectedValue(new Error('no'))
    await expect(updates.applyUpdate()).resolves.toBe('failed')
    expect(mockCaptureError).toHaveBeenCalledTimes(1)
  })
})

describe('reportEmergencyLaunch', () => {
  it('avisa solo si el arranque fue de emergencia', () => {
    updates.reportEmergencyLaunch()
    expect(mockCaptureError).not.toHaveBeenCalled()

    mockUpdates.isEmergencyLaunch = true
    updates.reportEmergencyLaunch()
    expect(mockCaptureError).toHaveBeenCalledTimes(1)
  })
})
