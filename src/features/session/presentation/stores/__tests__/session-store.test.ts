import { useSessionStore } from '../session-store'

const { succeed, acknowledgeLoss } = useSessionStore.getState()

beforeEach(() => {
  useSessionStore.setState({ status: 'idle', session: null, error: null, sessionLost: false })
})

describe('session-store', () => {
  it('la primera sesión y la misma de siempre no cuentan como pérdida', () => {
    succeed({ userId: 'u1' })
    succeed({ userId: 'u1' })
    expect(useSessionStore.getState().sessionLost).toBe(false)
  })

  it('una sesión con otro usuario marca la pérdida hasta que se atiende', () => {
    succeed({ userId: 'u1' })
    succeed({ userId: 'u2' })
    succeed({ userId: 'u2' })
    expect(useSessionStore.getState().sessionLost).toBe(true)

    acknowledgeLoss()
    expect(useSessionStore.getState().sessionLost).toBe(false)
  })
})
