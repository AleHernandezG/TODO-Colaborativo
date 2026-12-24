import { render } from '@testing-library/react-native'

import i18n from '../../lib/i18n'
import { StatusStrip } from '../StatusStrip'

jest.mock('../Icon', () => ({ Icon: () => null }))

describe('StatusStrip', () => {
  beforeEach(async () => {
    await i18n.changeLanguage('es')
  })

  it('con conexión no pinta nada', async () => {
    const view = await render(<StatusStrip status="ok" code={null} />)

    expect(view.queryByText(/./)).toBeNull()
  })

  it('la región viva no se aplana en Android', async () => {
    const view = await render(<StatusStrip status="offline" code={null} />)

    expect(view.root?.props).toMatchObject({
      accessibilityLiveRegion: 'polite',
      collapsable: false,
    })
  })

  it('con el servidor inalcanzable enseña el código', async () => {
    const view = await render(<StatusStrip status="unreachable" code="timeout" />)

    expect(view.getByText(/No se llega al servidor.*\(timeout\)/)).toBeTruthy()
  })

  it('si solo falla el canal no dice que el servidor no responde', async () => {
    const view = await render(<StatusStrip status="channelDown" code="realtime" />)

    expect(view.getByText(/Tira hacia abajo.*\(realtime\)/)).toBeTruthy()
    expect(view.queryByText(/No se llega/)).toBeNull()
  })

  it('con red no promete que un cambio se enviará', async () => {
    for (const language of ['es', 'en']) {
      await i18n.changeLanguage(language)
      for (const status of ['checking', 'unreachable', 'channelDown'] as const) {
        const message = i18n.t(`connection.${status}`)
        expect(message).not.toMatch(/se enviará|will be sent/)
      }
    }
  })
})
