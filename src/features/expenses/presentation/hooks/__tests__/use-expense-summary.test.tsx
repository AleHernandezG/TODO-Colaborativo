import { renderHook } from '@testing-library/react-native'

import { useExpenseSummary } from '../use-expense-summary'

const mockMembers = jest.fn()

jest.mock('@/features/community', () => ({
  useCommunityMembers: () => ({ data: mockMembers(), refetch: jest.fn() }),
}))
jest.mock('@/shared/hooks/use-sync-status', () => ({
  useSyncStatus: () => ({ online: true, pendingChanges: 0 }),
}))
jest.mock('../use-settlements', () => ({
  useSettlements: () => ({ data: [], refetch: jest.fn() }),
}))
jest.mock('../use-expenses', () => {
  const paid = (id: string, by: string, amountCents: number, owedBy: string) => ({
    id,
    amountCents,
    paidByMemberId: by,
    shares: [{ id: `${id}-share`, memberId: owedBy, shareCents: amountCents }],
  })
  const data = [paid('e1', 'dani', 9000, 'eva'), paid('e2', 'bea', 700, 'ana')]
  return { useExpenses: () => ({ data, refetch: jest.fn() }) }
})

const membersSeenBy = (selfId: string | null) =>
  ['dani', 'eva', 'bea', 'ana'].map((id) => ({ id, username: id, isSelf: id === selfId }))

async function pairsSeenBy(selfId: string | null) {
  const members = membersSeenBy(selfId)
  mockMembers.mockReturnValue(members)
  const { result } = await renderHook(() => useExpenseSummary('c1'))
  return result.current.transfers.map((debt) => `${debt.fromMemberId}-${debt.toMemberId}`)
}

describe('useExpenseSummary', () => {
  it('sin saber quién soy deja el orden del cálculo', async () => {
    expect(await pairsSeenBy(null)).toEqual(['eva-dani', 'ana-bea'])
  })

  it.each([
    ['debo', 'ana'],
    ['me deben', 'bea'],
  ])('lo que %s va primero y no se pierde ninguna deuda', async (_case, selfId) => {
    expect(await pairsSeenBy(selfId)).toEqual(['ana-bea', 'eva-dani'])
  })
})
