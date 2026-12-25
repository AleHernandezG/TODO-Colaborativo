import { act, fireEvent, render } from '@testing-library/react-native'
import type { ReactNode } from 'react'
import { BackHandler, Text } from 'react-native'

import { useActiveCommunityStore } from '@/features/community'
import { ServerError } from '@/shared/lib/errors'
import i18n from '@/shared/lib/i18n'

import type { Item } from '../../../domain/item'
import { useItemsChannelStore } from '../../stores/items-channel-store'
import { ShoppingModeScreen } from '../ShoppingModeScreen'

const mockGoToTab = jest.fn()
const mockToggle = jest.fn()
const mockRefetch = jest.fn()
let mockQueuedIds = new Set<string>()
let mockQuery: Record<string, unknown> = {}
let mockConnection = { status: 'ok', code: null as string | null }
let mockChannelSeen = ''

const apples: Item = {
  id: '1',
  name: 'Manzanas',
  quantity: 2,
  isPurchased: false,
  imagePath: null,
  catalogProductId: null,
  category: 'fruits_vegetables',
  createdAt: '2026-09-07T10:00:00Z',
}

const milk: Item = {
  id: '2',
  name: 'Leche',
  quantity: 1,
  isPurchased: true,
  imagePath: null,
  catalogProductId: null,
  category: 'dairy_eggs',
  createdAt: '2026-09-07T10:01:00Z',
}

jest.mock('expo-router', () => ({ Redirect: () => null }))

jest.mock('@/shared/hooks/use-go-to-tab', () => ({
  useGoToTab: () => mockGoToTab,
}))

jest.mock('@/shared/hooks/use-connection-state', () => ({
  useConnectionState: (input: { channel: string }) => {
    mockChannelSeen = input.channel
    return mockConnection
  },
}))

jest.mock('../../hooks/use-queued-item-ids', () => ({
  useQueuedItemIds: () => mockQueuedIds,
}))

jest.mock('../../hooks/use-items', () => ({
  useItems: () => mockQuery,
}))

jest.mock('../../hooks/use-toggle-purchased', () => ({
  useTogglePurchased: () => ({ mutate: mockToggle }),
}))

jest.mock('@/shared/lib/keep-awake', () => ({
  useKeepAwakeSafe: jest.fn(),
}))

type MockDialogProps = {
  visible: boolean
  title: string
  confirmLabel: string
  onConfirm: () => void
  cancelLabel: string
  onDismiss: () => void
  children?: ReactNode
}

const MockDialog = ({
  visible,
  title,
  confirmLabel,
  onConfirm,
  cancelLabel,
  onDismiss,
  children,
}: MockDialogProps) => {
  if (!visible) return null
  return (
    <>
      <Text>{title}</Text>
      {children}
      <Text onPress={onConfirm} accessibilityRole="button" accessibilityLabel={confirmLabel}>
        {confirmLabel}
      </Text>
      <Text onPress={onDismiss} accessibilityRole="button" accessibilityLabel={cancelLabel}>
        {cancelLabel}
      </Text>
    </>
  )
}

jest.mock('@/shared/ui/Dialog', () => ({
  Dialog: (props: MockDialogProps) => MockDialog(props),
}))

function query(overrides: Record<string, unknown> = {}) {
  return {
    data: [apples, milk],
    isLoading: false,
    isError: false,
    isPaused: false,
    isFetching: false,
    error: null,
    failureReason: null,
    refetch: mockRefetch,
    ...overrides,
  }
}

const dialogTitle = '¿Finalizar la compra?'
const exitLabel = 'Salir del modo supermercado'

const insideDialog = { includeHiddenElements: true }

describe('ShoppingModeScreen', () => {
  let listen: jest.SpyInstance

  const pressBack = async () => {
    const handlers = listen.mock.calls.filter(([event]) => event === 'hardwareBackPress')
    const onBack = handlers.at(-1)?.[1] as () => boolean
    let handled = false
    await act(async () => {
      handled = onBack()
    })
    return handled
  }

  const markApples = async () => {
    const view = await render(<ShoppingModeScreen />)
    await fireEvent.press(view.getByLabelText('Manzanas, cantidad 2, pendiente'))
    mockQuery = query({ data: [{ ...apples, isPurchased: true }, milk] })
    await view.rerender(<ShoppingModeScreen />)
    return view
  }

  beforeEach(async () => {
    jest.clearAllMocks()
    listen = jest.spyOn(BackHandler, 'addEventListener')
    mockQueuedIds = new Set()
    mockQuery = query()
    mockConnection = { status: 'ok', code: null }
    useItemsChannelStore.getState().clear()
    await i18n.changeLanguage('es')
    useActiveCommunityStore.setState({
      membership: {
        community: { id: 'comm-1', name: 'Mi Casa', joinCode: 'ABCD-1234' },
        username: 'Alex',
      },
    })
  })

  it('enseña la lista, el progreso y solo lo que falta', async () => {
    const view = await render(<ShoppingModeScreen />)

    expect(view.getByText('Comprando · Mi Casa')).toBeTruthy()
    expect(view.getByText('1 de 2 en el carro')).toBeTruthy()
    expect(view.getByText('50 %')).toBeTruthy()
    expect(view.getByText('Manzanas')).toBeTruthy()
    expect(view.queryByText('Leche')).toBeNull()
  })

  it('filtra lo que ya está en el carro', async () => {
    const view = await render(<ShoppingModeScreen />)
    await fireEvent.press(view.getByRole('button', { name: 'En el carro' }))

    expect(view.getByText('Leche')).toBeTruthy()
    expect(view.queryByText('Manzanas')).toBeNull()
  })

  it('tocar la fila marca el artículo', async () => {
    const view = await render(<ShoppingModeScreen />)
    await fireEvent.press(view.getByLabelText('Manzanas, cantidad 2, pendiente'))

    expect(mockToggle).toHaveBeenCalledWith(apples)
  })

  it('finalizar la compra pide confirmación y vuelve a la Lista', async () => {
    const view = await render(<ShoppingModeScreen />)
    await fireEvent.press(view.getByRole('button', { name: 'Finalizar compra' }))
    expect(view.getByText(dialogTitle, insideDialog)).toBeTruthy()
    expect(view.queryByRole('button', { name: 'Finalizar compra' })).toBeNull()

    await fireEvent.press(view.getByRole('button', { name: 'Finalizar y salir', ...insideDialog }))
    expect(mockGoToTab).toHaveBeenCalledWith('/list')
  })

  it('atrás sin haber marcado nada vuelve sin preguntar, aunque ya hubiera comprados', async () => {
    const view = await render(<ShoppingModeScreen />)

    expect(await pressBack()).toBe(true)
    expect(mockGoToTab).toHaveBeenCalledWith('/list')
    expect(view.queryByText(dialogTitle, insideDialog)).toBeNull()
  })

  it('atrás tras marcar pregunta, y otro atrás cierra la pregunta', async () => {
    const view = await markApples()

    expect(await pressBack()).toBe(true)
    expect(view.getByText(dialogTitle, insideDialog)).toBeTruthy()
    expect(mockGoToTab).not.toHaveBeenCalled()

    expect(await pressBack()).toBe(true)
    expect(view.queryByText(dialogTitle, insideDialog)).toBeNull()
    expect(mockGoToTab).not.toHaveBeenCalled()
  })

  it('la cruz tras marcar pregunta, y cancelar deja en la pantalla', async () => {
    const view = await markApples()
    await fireEvent.press(view.getByRole('button', { name: exitLabel }))
    expect(view.getByText(dialogTitle, insideDialog)).toBeTruthy()

    await fireEvent.press(view.getByRole('button', { name: 'Cancelar', ...insideDialog }))
    expect(view.queryByText(dialogTitle, insideDialog)).toBeNull()
    expect(mockGoToTab).not.toHaveBeenCalled()
  })

  it('si el servidor rechaza el marcado, atrás ya no pregunta', async () => {
    const view = await markApples()
    mockQuery = query()
    await view.rerender(<ShoppingModeScreen />)
    await pressBack()

    expect(mockGoToTab).toHaveBeenCalledWith('/list')
  })

  it('un artículo con un cambio en la cola lo dice en la fila', async () => {
    mockQueuedIds = new Set(['1'])
    const view = await render(<ShoppingModeScreen />)

    expect(
      view.getByLabelText('Manzanas, cantidad 2, pendiente. Se enviará al recuperar la conexión'),
    ).toBeTruthy()
  })

  it('un error al cargar sale con su código y no como lista vacía', async () => {
    jest.spyOn(console, 'error').mockImplementation(() => undefined)
    jest.spyOn(console, 'warn').mockImplementation(() => undefined)
    mockQuery = query({
      data: undefined,
      isError: true,
      error: new ServerError('items.list', 'permission denied', '42501'),
    })
    const view = await render(<ShoppingModeScreen />)

    expect(view.getByText(/\(42501\)/)).toBeTruthy()
    expect(view.queryByText('No hay nada que comprar')).toBeNull()
    expect(view.queryByRole('button', { name: 'Finalizar compra' })).toBeNull()

    await fireEvent.press(view.getByRole('button', { name: i18n.t('common.retry') }))
    expect(mockRefetch).toHaveBeenCalled()
  })

  it('usa el estado del canal que abrió la Lista, y solo el de esta lista', async () => {
    useItemsChannelStore.getState().setStatus('comm-1', 'disconnected')
    const view = await render(<ShoppingModeScreen />)
    expect(mockChannelSeen).toBe('disconnected')

    await act(async () => useItemsChannelStore.getState().setStatus('comm-2', 'connected'))
    await view.rerender(<ShoppingModeScreen />)
    expect(mockChannelSeen).toBe('connecting')
  })

  it.each([
    ['channelDown', true],
    ['unreachable', false],
  ] as const)(
    'con datos guardados y la franja en %s, el error de carga sale: %s',
    async (status, shown) => {
      jest.spyOn(console, 'error').mockImplementation(() => undefined)
      jest.spyOn(console, 'warn').mockImplementation(() => undefined)
      mockConnection = { status, code: 'realtime' }
      mockQuery = query({
        isError: true,
        error: new ServerError('items.list', 'permission denied', '42501'),
      })
      const view = await render(<ShoppingModeScreen />)

      expect(view.queryByText(/\(42501\)/) !== null).toBe(shown)
      expect(view.getByText('Manzanas')).toBeTruthy()
    },
  )

  it('sin red y sin copia no dice que la lista esté vacía', async () => {
    mockQuery = query({ data: undefined, isPaused: true })
    const view = await render(<ShoppingModeScreen />)

    expect(view.getByText(i18n.t('list.offline.noList'))).toBeTruthy()
    expect(view.queryByText('No hay nada que comprar')).toBeNull()
  })

  it('sin red, una lista vacía ya guardada sale como vacía', async () => {
    mockQuery = query({ data: [], isPaused: true, isError: true })
    const view = await render(<ShoppingModeScreen />)

    expect(view.getByText('No hay nada que comprar')).toBeTruthy()
    expect(view.queryByText(i18n.t('list.offline.noList'))).toBeNull()
  })

  it('al cambiar de lista no conserva el filtro ni el diálogo de la anterior', async () => {
    const view = await markApples()
    await fireEvent.press(view.getByRole('button', { name: 'En el carro' }))
    await pressBack()
    expect(view.getByText(dialogTitle, insideDialog)).toBeTruthy()

    mockQuery = query()
    await act(async () => {
      useActiveCommunityStore.setState({
        membership: {
          community: { id: 'comm-2', name: 'Oficina', joinCode: 'EFGH-5678' },
          username: 'Alex',
        },
      })
    })

    expect(view.queryByText(dialogTitle, insideDialog)).toBeNull()
    expect(view.getByText('Manzanas')).toBeTruthy()
    expect(view.queryByText('Leche')).toBeNull()
  })

  it('una lista sin artículos ofrece volver', async () => {
    mockQuery = query({ data: [] })
    const view = await render(<ShoppingModeScreen />)
    await fireEvent.press(view.getByRole('button', { name: 'Volver a la lista' }))

    expect(mockGoToTab).toHaveBeenCalledWith('/list')
  })
})
