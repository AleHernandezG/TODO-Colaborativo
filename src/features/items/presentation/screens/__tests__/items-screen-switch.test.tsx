import { render } from '@testing-library/react-native'

import { ItemsScreen } from '../ItemsScreen'

let mockActiveId = 'home'
const mockSeen: { header: string; items: string }[] = []

jest.mock('expo-router', () => ({
  Redirect: () => null,
  useRouter: () => ({ push: jest.fn() }),
}))

jest.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}))

jest.mock('../../components/EditItemDialog', () => ({ EditItemDialog: () => null }))
jest.mock('../../components/AddItemBar', () => ({
  AddItemBar: () => {
    const { useState } = jest.requireActual('react')
    const { Text } = jest.requireActual('react-native')
    const [mountedFor] = useState(mockActiveId)
    return <Text testID="mounted-for">{mountedFor}</Text>
  },
}))

jest.mock('@/features/community', () => ({
  CommunityHeader: () => null,
  PinReminderCard: () => null,
  ViewersLine: () => null,
  useViewers: () => [],
  useActiveCommunityStore: (selector: (state: unknown) => unknown) =>
    selector({
      membership: { community: { id: mockActiveId, name: mockActiveId }, username: 'Ana' },
    }),
}))

jest.mock('@/features/catalog', () => ({ useCatalogProducts: () => ({}) }))
jest.mock('@/shared/hooks/use-connection-state', () => ({
  useConnectionState: () => ({ status: null, code: null }),
}))
jest.mock('@/shared/hooks/use-failure-message', () => ({ useFailureMessage: () => jest.fn() }))

jest.mock('../../hooks/use-items', () => ({
  useItems: (communityId: string) => {
    mockSeen.push({ header: mockActiveId, items: communityId })
    return {
      data: [
        {
          id: `item-${communityId}`,
          name: `Pan de ${communityId}`,
          quantity: 1,
          isPurchased: false,
          imagePath: null,
          catalogProductId: null,
          category: 'other',
          createdAt: '2026-12-01T10:00:00Z',
        },
      ],
      isLoading: false,
      isError: false,
      isPaused: false,
      error: null,
      failureReason: null,
      isFetching: false,
      refetch: jest.fn(),
    }
  },
}))

jest.mock('../../hooks/use-item-image-url', () => ({ useItemImageUrl: () => ({ data: null }) }))
jest.mock('../../hooks/use-items-realtime', () => ({ useItemsRealtime: () => 'connected' }))
jest.mock('../../hooks/use-queued-item-ids', () => ({ useQueuedItemIds: () => new Set() }))
jest.mock('../../hooks/use-add-item', () => ({ useAddItem: () => ({ mutate: jest.fn() }) }))
jest.mock('../../hooks/use-toggle-purchased', () => ({
  useTogglePurchased: () => ({ mutate: jest.fn() }),
}))
jest.mock('../../hooks/use-edit-item', () => ({
  useEditItem: () => ({ mutate: jest.fn(), isPending: false, variables: null }),
}))
jest.mock('../../hooks/use-delete-item', () => ({ useDeleteItem: () => jest.fn() }))
jest.mock('../../hooks/use-export-list-pdf', () => ({
  useExportListPdf: () => ({ exportPdf: jest.fn(), isExporting: false }),
}))

describe('ItemsScreen al cambiar de lista', () => {
  it('se vuelve a montar sin enseñar nada de la lista anterior', async () => {
    mockActiveId = 'home'
    const view = await render(<ItemsScreen />)
    expect(view.getByText('Pan de home')).toBeTruthy()

    mockActiveId = 'work'
    await view.rerender(<ItemsScreen />)

    expect(view.getByText('Pan de work')).toBeTruthy()
    expect(view.queryByText('Pan de home')).toBeNull()
    expect(view.getByTestId('mounted-for')).toHaveTextContent('work')
    expect(mockSeen.filter(({ header, items }) => header !== items)).toEqual([])
  })
})
