import { act, fireEvent, render, screen } from '@testing-library/react-native'

import { PinScreen } from '../PinScreen'

const mockMutate = jest.fn()
let mockPending = false

jest.mock('expo-router', () => ({
  Redirect: () => null,
  useRouter: () => ({ canGoBack: () => true, back: jest.fn(), replace: jest.fn() }),
}))
jest.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}))
jest.mock('../../hooks/use-my-pin-state', () => ({
  useMyPinState: () => ({ data: 'none', isError: false, isPaused: false, refetch: jest.fn() }),
}))
jest.mock('../../hooks/use-set-my-pin', () => ({
  useSetMyPin: () => ({ mutate: mockMutate, isPending: mockPending }),
}))
jest.mock('../../stores/active-community-store', () => ({
  useActiveCommunityStore: (select: (state: unknown) => unknown) =>
    select({ membership: { community: { id: 'c1', name: 'Casa' }, username: 'Ana' } }),
}))

beforeEach(() => {
  mockPending = false
  jest.useFakeTimers()
})

afterEach(() => {
  jest.useRealTimers()
})

describe('PinScreen', () => {
  it('«Ver las cifras» es una sola casilla y enseña los campos', async () => {
    await render(<PinScreen />)
    expect(screen.getByTestId('pin-new').props.secureTextEntry).toBe(true)

    await fireEvent.press(screen.getByRole('checkbox', { name: 'members.pin.showDigits' }))

    expect(screen.getByRole('checkbox', { name: 'members.pin.showDigits' })).toBeChecked()
    expect(screen.getByTestId('pin-new').props.secureTextEntry).toBe(false)
  })

  it('mientras envía, el botón dice qué hace y luego que tarda', async () => {
    mockPending = true
    await render(<PinScreen />)
    expect(screen.getByRole('button', { name: 'members.pin.sending' })).toBeDisabled()

    await act(async () => {
      jest.advanceTimersByTime(3000)
    })

    expect(screen.getByRole('button', { name: 'members.pin.waiting' })).toBeDisabled()
  })
})
