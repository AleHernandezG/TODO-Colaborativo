import { fireEvent, render, screen } from '@testing-library/react-native'

import type { Membership } from '../../../domain/community'
import { MyListsShortcut } from '../MyListsShortcut'

let mockQuery: Record<string, unknown> = {}
const mockRefetch = jest.fn()
const mockOpenCommunity = jest.fn()

jest.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string, params?: Record<string, unknown>) =>
      params ? `${key} ${Object.values(params).join(' ')}` : key,
  }),
}))

jest.mock('@/shared/hooks/use-failure-message', () => ({
  useFailureMessage: () => (_cause: unknown, message: string) => `${message} (42501)`,
}))

jest.mock('../../hooks/use-my-communities', () => ({
  useMyCommunities: () => ({
    status: mockQuery.data ? 'success' : 'pending',
    refetch: mockRefetch,
    ...mockQuery,
  }),
}))

jest.mock('../../hooks/use-open-community', () => ({
  useOpenCommunity: () => mockOpenCommunity,
}))

const casa: Membership = {
  community: { id: 'c1', name: 'Casa', joinCode: 'CODE-c1' },
  username: 'Ana',
}

describe('MyListsShortcut', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    mockQuery = {}
  })

  it('no pinta nada mientras no se sabe si tengo listas', async () => {
    await render(<MyListsShortcut />)

    expect(screen.queryByText('lists.backToYours')).toBeNull()
    expect(screen.queryByText('common.retry')).toBeNull()
  })

  it('no pinta nada si no estoy en ninguna', async () => {
    mockQuery = { data: [] }
    await render(<MyListsShortcut />)

    expect(screen.queryByRole('radio')).toBeNull()
  })

  it('ofrece mis listas sin marcar ninguna y abre la que se toca', async () => {
    mockQuery = { data: [casa] }
    await render(<MyListsShortcut />)

    const option = screen.getByRole('radio', { name: 'lists.option Casa Ana' })
    expect(option).not.toBeChecked()

    await fireEvent.press(option)
    expect(mockOpenCommunity).toHaveBeenCalledWith('c1')
  })

  it('dice que no se pudo mirar y deja reintentar', async () => {
    mockQuery = { status: 'error', error: new Error('denied') }
    await render(<MyListsShortcut />)

    expect(screen.getByText('lists.checkError (42501)')).toBeOnTheScreen()
    await fireEvent.press(screen.getByRole('button', { name: 'common.retry' }))
    expect(mockRefetch).toHaveBeenCalledTimes(1)
  })

  it('también lo dice si antes no había ninguna y falla el refresco', async () => {
    mockQuery = { data: [], status: 'error', error: new Error('denied') }
    await render(<MyListsShortcut />)

    expect(screen.getByText('lists.checkError (42501)')).toBeOnTheScreen()
  })

  it('mientras reintenta sigue enseñando el error', async () => {
    mockQuery = { status: 'error', error: new Error('denied') }
    const view = await render(<MyListsShortcut />)

    mockQuery = { status: 'pending', error: null, isFetching: true }
    await view.rerender(<MyListsShortcut />)
    expect(screen.getByText('lists.checkError (42501)')).toBeOnTheScreen()
    expect(screen.getByRole('button', { name: 'common.retry' })).toBeBusy()

    mockQuery = { data: [] }
    await view.rerender(<MyListsShortcut />)
    expect(screen.queryByText('lists.checkError (42501)')).toBeNull()
  })

  it('con listas guardadas las enseña y avisa de que puede faltar alguna', async () => {
    mockQuery = { data: [casa], status: 'error', error: new Error('denied') }
    await render(<MyListsShortcut />)

    expect(screen.getByRole('radio')).toBeOnTheScreen()
    expect(screen.getByText('lists.mayBeMissing (42501)')).toBeOnTheScreen()
  })
})
