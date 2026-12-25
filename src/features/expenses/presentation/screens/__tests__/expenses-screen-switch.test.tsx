import { act, render } from '@testing-library/react-native'

import { ExpensesScreen } from '../ExpensesScreen'

let mockActiveId = 'home'
const mockRefetchExpenses = jest.fn()
const mockRefetchSettlements = jest.fn()
const mockRefetchMembers = jest.fn()
const mockSeen: { active: string; expenses: string }[] = []

jest.mock('../../hooks/use-queued-expense-ids', () => ({
  useQueuedExpenseIds: () => new Set(),
}))
jest.mock('expo-router', () => ({
  Redirect: () => null,
  useRouter: () => ({ push: jest.fn() }),
}))

jest.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}))

jest.mock('@/features/community', () => ({
  CommunityHeader: () => {
    const { useState } = jest.requireActual('react')
    const { Text } = jest.requireActual('react-native')
    const [mountedFor] = useState(mockActiveId)
    return <Text testID="mounted-for">{mountedFor}</Text>
  },
  useCommunityMembers: (communityId: string) => ({
    data: [
      { id: 'ana', username: 'Ana', isSelf: true },
      { id: `debtor-${communityId}`, username: `Deudor de ${communityId}`, isSelf: false },
    ],
    refetch: mockRefetchMembers,
  }),
  useActiveCommunityStore: (selector: (state: unknown) => unknown) =>
    selector({
      membership: { community: { id: mockActiveId, name: mockActiveId }, username: 'Ana' },
    }),
}))

jest.mock('@/shared/hooks/use-connection-state', () => ({
  useConnectionState: () => ({ status: null, code: null }),
}))
jest.mock('@/shared/hooks/use-failure-message', () => ({ useFailureMessage: () => jest.fn() }))
jest.mock('../../components/BalanceSummaryCard', () => ({ BalanceSummaryCard: () => null }))
jest.mock('../../components/SettleDebtDialog', () => ({ SettleDebtDialog: () => null }))
jest.mock('../../components/DebtRow', () => ({
  DebtRow: ({ transfer }: { transfer: { fromUsername: string } }) => {
    const { Text } = jest.requireActual('react-native')
    return <Text>{transfer.fromUsername}</Text>
  },
}))

jest.mock('../../hooks/use-expenses', () => ({
  useExpenses: (communityId: string) => {
    mockSeen.push({ active: mockActiveId, expenses: communityId })
    return {
      data: [
        {
          id: `expense-${communityId}`,
          communityId,
          description: 'Cena',
          amountCents: 1200,
          currency: 'EUR',
          paidByMemberId: 'ana',
          shares: [{ id: 'share-1', memberId: `debtor-${communityId}`, shareCents: 1200 }],
          createdAt: '2026-12-01T10:00:00Z',
        },
      ],
      error: null,
      failureReason: null,
      isFetching: false,
      refetch: mockRefetchExpenses,
    }
  },
}))
jest.mock('../../hooks/use-settlements', () => ({
  useSettlements: () => ({ data: [], refetch: mockRefetchSettlements }),
}))
jest.mock('@/shared/hooks/use-sync-status', () => ({
  useSyncStatus: () => ({ online: true, pendingChanges: 0 }),
}))
jest.mock('../../hooks/use-expenses-realtime', () => ({ useExpensesRealtime: () => 'connected' }))

describe('ExpensesScreen al cambiar de lista', () => {
  it('se vuelve a montar sin enseñar nada de la lista anterior', async () => {
    mockActiveId = 'home'
    const view = await render(<ExpensesScreen />)
    expect(view.getByText('Deudor de home')).toBeTruthy()

    mockActiveId = 'work'
    await view.rerender(<ExpensesScreen />)

    expect(view.getByText('Deudor de work')).toBeTruthy()
    expect(view.queryByText('Deudor de home')).toBeNull()
    expect(view.getByTestId('mounted-for')).toHaveTextContent('work')
    expect(mockSeen.filter(({ active, expenses }) => active !== expenses)).toEqual([])
  })
})

describe('ExpensesScreen al tirar hacia abajo', () => {
  it('recarga gastos, liquidaciones y miembros', async () => {
    const view = await render(<ExpensesScreen />)
    const [scroll] = view.root?.queryAll((node) => Boolean(node.props.refreshControl)) ?? []

    await act(() => scroll?.props.refreshControl.props.onRefresh())

    expect(mockRefetchExpenses).toHaveBeenCalledTimes(1)
    expect(mockRefetchSettlements).toHaveBeenCalledTimes(1)
    expect(mockRefetchMembers).toHaveBeenCalledTimes(1)
  })
})
