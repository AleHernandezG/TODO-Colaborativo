import { fireEvent, render, screen } from '@testing-library/react-native'

import { BuildTag } from '../BuildTag'

jest.mock('expo-updates', () => ({
  __esModule: true,
  isEmergencyLaunch: false,
  isEmbeddedLaunch: false,
  updateId: null,
  channel: 'preview',
  runtimeVersion: '1.3.1',
}))
jest.mock('expo-constants', () => ({
  __esModule: true,
  default: { expoConfig: { version: '1.3.1' } },
}))
jest.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string, values: Record<string, unknown> = {}) => {
      const text = key
        .split('.')
        .reduce<unknown>(
          (node, part) => (node as Record<string, unknown>)[part],
          jest.requireActual('../../lib/i18n/es.json'),
        )
      return String(text).replace(/{{(\w+)}}/g, (_match, name) => String(values[name]))
    },
  }),
}))

const mockUpdates = jest.requireMock('expo-updates')
const globals = globalThis as unknown as { __DEV__: boolean }
const updateId = '01a2af14-1111-2222-3333-444444444444'

afterEach(() => {
  globals.__DEV__ = true
})

describe('BuildTag', () => {
  it.each([
    ['desarrollo', true, { updateId: null }, 'v1.3.1 · desarrollo'],
    ['el bundle del APK', false, { isEmbeddedLaunch: true, updateId }, 'v1.3.1 · base'],
    ['un update', false, { updateId }, 'v1.3.1 · 01a2af14'],
    [
      'un arranque de emergencia',
      false,
      { isEmergencyLaunch: true, isEmbeddedLaunch: true, updateId },
      'v1.3.1 · base (recuperada)',
    ],
  ])('distingue %s', async (_name, dev, state, text) => {
    Object.assign(mockUpdates, { isEmergencyLaunch: false, isEmbeddedLaunch: false }, state)
    globals.__DEV__ = dev
    await render(<BuildTag />)
    expect(screen.getByText(text)).toBeTruthy()
  })

  it('la pulsación larga enseña el canal y la vuelve a esconder', async () => {
    await render(<BuildTag />)
    const tag = screen.getByLabelText(/^Versión 1.3.1/)
    await fireEvent(tag, 'longPress')
    expect(screen.getByText('canal preview · runtime 1.3.1')).toBeTruthy()
    await fireEvent(tag, 'longPress')
    expect(screen.queryByText('canal preview · runtime 1.3.1')).toBeNull()
  })
})
