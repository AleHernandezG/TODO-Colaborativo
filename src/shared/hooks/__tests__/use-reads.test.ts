import { renderHook } from '@testing-library/react-native'

import { type Read, useReads } from '../use-reads'

let mockOnline = true
jest.mock('../use-sync-status', () => ({ useSyncStatus: () => ({ online: mockOnline }) }))

const read = (changes: Partial<Read> = {}): Read => ({
  data: [],
  error: null,
  failureReason: null,
  isFetching: false,
  refetch: jest.fn().mockResolvedValue(undefined),
  ...changes,
})

const failed = new Error('42501')

async function phaseOf(reads: Read[]) {
  const { result } = await renderHook(() => useReads(reads))
  return result.current
}

describe('useReads', () => {
  beforeEach(() => {
    mockOnline = true
  })

  it('está lista cuando todas tienen datos, aunque una haya fallado al recargar', async () => {
    const reads = await phaseOf([read(), read({ error: failed })])
    expect(reads.phase).toBe('ready')
    expect(reads.error).toBe(failed)
  })

  it('da error si a una le faltan los datos, aunque las demás los tengan', async () => {
    const reads = await phaseOf([read(), read({ data: undefined, error: failed })])
    expect(reads.phase).toBe('error')
    expect(reads.error).toBe(failed)
  })

  it('espera mientras falta alguna y nada ha fallado', async () => {
    expect((await phaseOf([read(), read({ data: undefined })])).phase).toBe('loading')
  })

  it('sin red y sin datos guardados no se queda cargando', async () => {
    mockOnline = false
    expect((await phaseOf([read({ data: undefined })])).phase).toBe('offline')
    expect((await phaseOf([read()])).phase).toBe('ready')
  })

  it('enseña como fallo de carga el intento que todavía se reintenta', async () => {
    const reads = await phaseOf([read({ data: undefined, failureReason: failed })])
    expect(reads.phase).toBe('loading')
    expect(reads.loadError).toBe(failed)
  })

  it('recarga todas a la vez', async () => {
    const all = [read(), read()]
    await (await phaseOf(all)).refetch()
    all.forEach(({ refetch }) => expect(refetch).toHaveBeenCalledTimes(1))
  })
})
