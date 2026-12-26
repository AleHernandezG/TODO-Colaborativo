import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native'
import type { ComponentType } from 'react'

import { ServerError } from '@/shared/lib/errors'
import { OfflineError } from '@/shared/lib/network'

import { CreateCommunityScreen } from '../CreateCommunityScreen'
import { JoinCommunityScreen } from '../JoinCommunityScreen'

let mockOnline = true
const mockGoToTab = jest.fn()
const mockShowSnackbar = jest.fn()
const mockEnter = jest.fn()
const mockJoin = jest.fn()
const mockCreate = jest.fn()

jest.mock('expo-router', () => ({
  useRouter: () => ({ canGoBack: () => true, back: jest.fn(), replace: jest.fn() }),
}))
jest.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string, values?: { message?: string; code?: string }) =>
      values?.message ? `${values.message} (${values.code})` : key,
  }),
}))
jest.mock('@/shared/hooks/use-go-to-tab', () => ({ useGoToTab: () => mockGoToTab }))
jest.mock('@/shared/hooks/use-snackbar', () => ({ useSnackbar: () => mockShowSnackbar }))
jest.mock('@/shared/hooks/use-sync-status', () => ({
  useSyncStatus: () => ({ online: mockOnline, pendingChanges: 0 }),
}))
jest.mock('../../hooks/use-enter-community', () => ({ useEnterCommunity: () => mockEnter }))
jest.mock('../../../data/supabase-community-repository', () => ({
  supabaseCommunityRepository: {
    join: (input: unknown) => mockJoin(input),
    create: (input: unknown) => mockCreate(input),
  },
}))

const casa = { community: { id: 'c1', name: 'Casa', joinCode: 'PAN-42XK' }, username: 'Ana' }

let client: QueryClient

const tree = (Screen: ComponentType) => (
  <QueryClientProvider client={client}>
    <Screen />
  </QueryClientProvider>
)

async function renderScreen(Screen: ComponentType) {
  await render(tree(Screen))
}

async function fill(prefix: 'join' | 'create') {
  const first = prefix === 'join' ? 'join-community-code' : 'create-community-name'
  await fireEvent.changeText(screen.getByTestId(first), prefix === 'join' ? 'pan 42xk' : 'Casa')
  await fireEvent.changeText(screen.getByTestId(`${prefix}-community-username`), 'Ana')
  await fireEvent.changeText(screen.getByTestId(`${prefix}-community-pin`), '1234')
}

const press = (prefix: 'join' | 'create') =>
  fireEvent.press(screen.getByRole('button', { name: `community.${prefix}.submit` }))

beforeEach(() => {
  jest.clearAllMocks()
  jest.spyOn(console, 'error').mockImplementation(() => undefined)
  mockOnline = true
  client = new QueryClient({
    defaultOptions: { queries: { gcTime: Infinity }, mutations: { gcTime: Infinity } },
  })
})

afterEach(() => {
  client.clear()
  jest.restoreAllMocks()
})

describe('JoinCommunityScreen', () => {
  it('al volver a una lista perdida trae el código y el nombre, y pide el PIN', async () => {
    await renderScreen(() => (
      <JoinCommunityScreen prefill={{ joinCode: 'PAN-42XK', username: 'Ana' }} />
    ))
    expect(screen.getByTestId('join-community-code').props.value).toBe('PAN-42XK')
    expect(screen.getByTestId('join-community-username').props.value).toBe('Ana')
    expect(screen.getByTestId('join-community-pin').props.value).toBe('')
  })

  it('manda el código arreglado y entra en la lista', async () => {
    mockJoin.mockResolvedValue({ status: 'ok', membership: casa })
    await renderScreen(JoinCommunityScreen)
    await fill('join')
    await press('join')

    await waitFor(() => expect(mockGoToTab).toHaveBeenCalledWith('/list'))
    expect(mockJoin).toHaveBeenCalledWith({ joinCode: 'PAN-42XK', username: 'Ana', pin: '1234' })
    expect(mockEnter).toHaveBeenCalledWith(casa)
  })

  it.each([
    ['invalid_join_code', 'invalidJoinCode', 'join-community-code'],
    ['expired_join_code', 'expiredJoinCode', 'join-community-code'],
    ['username_taken', 'usernameTaken', 'join-community-username'],
    ['wrong_pin', 'wrongPin', 'join-community-pin'],
    ['too_many_attempts', 'tooManyAttempts', 'join-community-pin'],
  ])('%s sale en su campo y se va al corregirlo', async (status, message, field) => {
    mockJoin.mockResolvedValue({ status })
    await renderScreen(JoinCommunityScreen)
    await fill('join')
    await press('join')

    const text = `community.errors.${message} (${status})`
    expect(await screen.findByText(text)).toBeOnTheScreen()
    expect(screen.getByTestId(field).props.accessibilityHint).toBe(text)

    await fireEvent.changeText(screen.getByTestId(field), '')
    expect(screen.queryByText(text)).toBeNull()
    expect(mockGoToTab).not.toHaveBeenCalled()
  })

  it('con el código a medias lo dice sin llamar al servidor', async () => {
    await renderScreen(JoinCommunityScreen)
    await press('join')

    expect(await screen.findByText('community.errors.incompleteJoinCode')).toBeOnTheScreen()
    expect(mockJoin).not.toHaveBeenCalled()
  })

  it('avisa de una letra que ningún código lleva', async () => {
    await renderScreen(JoinCommunityScreen)
    await fireEvent.changeText(screen.getByTestId('join-community-code'), 'PAN-4O')

    expect(screen.getByText('community.errors.lookalike')).toBeOnTheScreen()
    expect(screen.getByTestId('join-community-code').props.value).toBe('PAN-4')

    await fireEvent.changeText(screen.getByTestId('join-community-code'), 'PAN-42')
    expect(screen.queryByText('community.errors.lookalike')).toBeNull()
  })

  it.each([
    ['sin red', new OfflineError(), 'community.join.offlineError'],
    [
      'sin respuesta',
      new ServerError('join_community', 'AbortError: Aborted'),
      'community.join.noAnswer',
    ],
  ])('%s lo dice y el botón vuelve a servir', async (_case, cause, text) => {
    mockJoin.mockRejectedValue(cause)
    await renderScreen(JoinCommunityScreen)
    await fill('join')
    await press('join')

    expect(await screen.findByText(text)).toBeOnTheScreen()
    expect(screen.getByRole('button', { name: 'community.join.submit' })).toBeEnabled()
    expect(screen.queryByText(/community\.errors/)).toBeNull()
  })

  it.each([
    ['un rechazo', { status: 'wrong_pin' }, null, 'community.join.rejectedAway'],
    [
      'que no hubo respuesta',
      null,
      new ServerError('join_community', 'AbortError: Aborted'),
      'community.join.unsure',
    ],
    ['un corte', null, new OfflineError(), 'community.join.offlineError'],
  ])('si ya se ha salido, avisa de %s', async (_case, result, cause, text) => {
    let settle: () => void = () => undefined
    mockJoin.mockReturnValue(
      new Promise((resolve, reject) => {
        settle = () => (cause ? reject(cause) : resolve(result))
      }),
    )
    await renderScreen(JoinCommunityScreen)
    await fill('join')
    await press('join')
    await waitFor(() => expect(mockJoin).toHaveBeenCalled())
    await screen.unmount()
    settle()

    await waitFor(() => expect(mockShowSnackbar).toHaveBeenCalledWith(text))
  })

  it('sin red enseña la franja propia y deja pulsar', async () => {
    mockOnline = false
    await renderScreen(JoinCommunityScreen)

    expect(screen.getByText('community.join.offlineStrip')).toBeOnTheScreen()
    expect(screen.getByRole('button', { name: 'community.join.submit' })).toBeEnabled()
  })
})

describe('CreateCommunityScreen', () => {
  it('se queda en carga hasta tener la lista y no la crea dos veces', async () => {
    let finish: (value: unknown) => void = () => undefined
    mockCreate.mockReturnValue(new Promise((resolve) => (finish = resolve)))
    await renderScreen(CreateCommunityScreen)
    await fill('create')
    await press('create')

    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'community.create.sending' })).toBeBusy(),
    )
    await fireEvent(screen.getByTestId('create-community-pin'), 'submitEditing')
    expect(mockGoToTab).not.toHaveBeenCalled()

    finish(casa)
    await waitFor(() => expect(mockGoToTab).toHaveBeenCalledWith('/list'))
    expect(mockCreate).toHaveBeenCalledTimes(1)
  })

  it('dos envíos seguidos crean una sola lista', async () => {
    mockCreate.mockReturnValue(new Promise(() => undefined))
    await renderScreen(CreateCommunityScreen)
    await fill('create')
    const { onSubmitEditing } = screen.getByTestId('create-community-pin').props
    await act(async () => {
      onSubmitEditing()
      onSubmitEditing()
    })

    expect(mockCreate).toHaveBeenCalledTimes(1)
  })

  it('al salir y volver sigue en carga, y avisa cuando la lista está', async () => {
    let finish: (value: unknown) => void = () => undefined
    mockCreate.mockReturnValue(new Promise((resolve) => (finish = resolve)))
    await renderScreen(CreateCommunityScreen)
    await fill('create')
    await press('create')
    await waitFor(() => expect(mockCreate).toHaveBeenCalled())
    await screen.unmount()

    await renderScreen(CreateCommunityScreen)
    expect(screen.getByRole('button', { name: 'community.create.sending' })).toBeBusy()

    await act(async () => finish(casa))
    await waitFor(() => expect(mockShowSnackbar).toHaveBeenCalledWith('lists.switched'))
    expect(mockEnter).toHaveBeenCalledWith(casa)
    expect(mockGoToTab).not.toHaveBeenCalled()
  })

  it('tras un intento dudoso, quedarse sin red no niega que se creara', async () => {
    mockCreate.mockRejectedValueOnce(new ServerError('create_community', 'Gateway Time-out'))
    mockCreate.mockRejectedValueOnce(new OfflineError())
    await renderScreen(CreateCommunityScreen)
    await fill('create')
    await press('create')
    expect(await screen.findByText('community.create.unsure')).toBeOnTheScreen()

    await press('create')
    await waitFor(() => expect(mockCreate).toHaveBeenCalledTimes(2))
    expect(await screen.findByText('community.create.unsure')).toBeOnTheScreen()
    expect(screen.queryByText('community.create.offlineError')).toBeNull()
  })

  it('sin respuesta avisa de que puede estar creada y vuelve a mirar mis listas', async () => {
    mockCreate.mockRejectedValue(new ServerError('create_community', 'AbortError: Aborted'))
    const invalidate = jest.spyOn(client, 'invalidateQueries')
    await renderScreen(CreateCommunityScreen)
    await fill('create')
    await press('create')

    expect(await screen.findByText('community.create.noAnswer')).toBeOnTheScreen()
    expect(invalidate).toHaveBeenCalledWith({ queryKey: ['my-communities'] })
  })

  it('el nombre corto sale en su campo sin llamar al servidor', async () => {
    await renderScreen(CreateCommunityScreen)
    await fill('create')
    await fireEvent.changeText(screen.getByTestId('create-community-name'), 'C')
    await press('create')

    expect(await screen.findByText('community.errors.invalidName')).toBeOnTheScreen()
    expect(mockCreate).not.toHaveBeenCalled()
  })
})

describe.each([
  { prefix: 'join' as const, Screen: JoinCommunityScreen, request: mockJoin },
  { prefix: 'create' as const, Screen: CreateCommunityScreen, request: mockCreate },
])('al volver la red en $prefix', ({ prefix, Screen, request }) => {
  const reconnect = async () => {
    mockOnline = false
    await screen.rerender(tree(Screen))
    mockOnline = true
    await screen.rerender(tree(Screen))
  }

  it('se quita el aviso de que no se envió', async () => {
    request.mockRejectedValue(new OfflineError())
    await renderScreen(Screen)
    await fill(prefix)
    await press(prefix)
    expect(await screen.findByText(`community.${prefix}.offlineError`)).toBeOnTheScreen()

    await reconnect()
    expect(screen.queryByText(`community.${prefix}.offlineError`)).toBeNull()
  })

  it('el aviso de que no se sabe si llegó se queda', async () => {
    request.mockRejectedValueOnce(new ServerError(prefix, 'AbortError: Aborted'))
    request.mockRejectedValueOnce(new OfflineError())
    await renderScreen(Screen)
    await fill(prefix)
    await press(prefix)
    expect(await screen.findByText(`community.${prefix}.noAnswer`)).toBeOnTheScreen()
    await press(prefix)
    expect(await screen.findByText(`community.${prefix}.unsure`)).toBeOnTheScreen()

    await reconnect()
    expect(screen.getByText(`community.${prefix}.unsure`)).toBeOnTheScreen()
  })
})
