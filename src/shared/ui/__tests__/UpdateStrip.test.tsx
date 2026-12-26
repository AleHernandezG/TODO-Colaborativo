import { onlineManager } from '@tanstack/react-query'
import { act, fireEvent, render, screen } from '@testing-library/react-native'

import { useUpdateOfferStore } from '../../hooks/use-update-offer'
import { UpdateStrip } from '../UpdateStrip'

const mockUseUpdates = jest.fn()
const mockApply = jest.fn()

jest.mock('../../lib/updates', () => ({
  useUpdates: () => mockUseUpdates(),
  applyUpdate: () => mockApply(),
}))
jest.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key }) }))

const pending = (updateId?: string) => ({ isUpdatePending: true, downloadedUpdate: { updateId } })

beforeEach(() => {
  jest.clearAllMocks()
  useUpdateOfferStore.setState({ dismissedId: null, restarting: false, problem: null })
  mockUseUpdates.mockReturnValue(pending('u1'))
})

afterEach(() => onlineManager.setOnline(true))

describe('UpdateStrip', () => {
  it('sin red no se ofrece, y vuelve al recuperarla', async () => {
    onlineManager.setOnline(false)
    await render(<UpdateStrip />)
    expect(screen.queryByText('update.ready')).toBeNull()

    await act(async () => onlineManager.setOnline(true))
    expect(screen.getByText('update.ready')).toBeTruthy()
  })

  it('no pinta nada sin un update descargado', async () => {
    mockUseUpdates.mockReturnValue({ isUpdatePending: false })
    await render(<UpdateStrip />)
    expect(screen.queryByText('update.ready')).toBeNull()
  })

  it('«Ahora no» la esconde en todas las pantallas hasta que llega otro update', async () => {
    const tree = (
      <>
        <UpdateStrip />
        <UpdateStrip />
      </>
    )
    await render(tree)
    await fireEvent.press(screen.getAllByRole('button', { name: 'update.later' })[0])
    expect(screen.queryByText('update.ready')).toBeNull()

    mockUseUpdates.mockReturnValue(pending('u2'))
    await screen.rerender(
      <>
        <UpdateStrip />
      </>,
    )
    expect(screen.getByText('update.ready')).toBeTruthy()
  })

  it.each(['busy', 'failed'] as const)('dice por qué no se reinició: %s', async (problem) => {
    mockApply.mockResolvedValue(problem)
    await render(<UpdateStrip />)
    await fireEvent.press(screen.getByRole('button', { name: 'update.restart' }))
    expect(await screen.findByText(`update.${problem}`)).toBeTruthy()
    expect(screen.getByText('update.ready')).toBeTruthy()
  })

  it('un segundo toque no reinicia dos veces', async () => {
    let finish: (value: string) => void = () => undefined
    mockApply.mockReturnValue(new Promise((resolve) => (finish = resolve)))
    await render(<UpdateStrip />)
    const button = screen.getByRole('button', { name: 'update.restart' })
    await fireEvent.press(button)
    await fireEvent.press(screen.getAllByRole('button')[1])
    expect(mockApply).toHaveBeenCalledTimes(1)
    await act(async () => finish('busy'))
  })
})
