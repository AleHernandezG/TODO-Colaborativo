import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, renderHook } from '@testing-library/react-native'
import type { PropsWithChildren } from 'react'

import type { Expense, Settlement } from '../../../domain/expense'
import { useDeleteExpense } from '../use-delete-expense'
import { useDeleteSettlement } from '../use-delete-settlement'

let mockOnline = true
const mockShow = jest.fn()

jest.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}))
jest.mock('../../mutations/expense-mutations', () => ({
  expenseMutationKeys: { removeExpense: ['removeExpense'], removeSettlement: ['removeSettlement'] },
}))
jest.mock('../use-expenses', () => ({ expensesKey: () => ['expenses'] }))
jest.mock('../use-settlements', () => ({ settlementsKey: () => ['settlements'] }))
jest.mock('@/shared/hooks/use-error-snackbar', () => ({ useErrorSnackbar: () => jest.fn() }))
jest.mock('@/shared/hooks/use-snackbar', () => ({ useSnackbar: () => mockShow }))
jest.mock('@/shared/hooks/use-sync-status', () => ({
  useSyncStatus: () => ({ online: mockOnline }),
}))

function Wrapper({ children }: PropsWithChildren) {
  return <QueryClientProvider client={new QueryClient()}>{children}</QueryClientProvider>
}

async function notices() {
  const { result } = await renderHook(
    () => ({ expense: useDeleteExpense('home'), settlement: useDeleteSettlement('home') }),
    { wrapper: Wrapper },
  )
  await act(async () => {
    result.current.expense({ id: 'e1', description: 'Farmacia' } as Expense)
    result.current.settlement({ id: 's1' } as Settlement)
  })
  return mockShow.mock.calls.map(([text]) => text)
}

describe('avisos al borrar un movimiento', () => {
  beforeEach(() => {
    jest.useFakeTimers()
    jest.clearAllMocks()
  })
  afterEach(() => jest.useRealTimers())

  it('con red dice que está borrado', async () => {
    mockOnline = true
    expect(await notices()).toEqual(['expenses.deleted', 'expenses.settlementDeleted'])
  })

  it('sin red dice que se borrará, no que está borrado', async () => {
    mockOnline = false
    expect(await notices()).toEqual(['expenses.deleteQueued', 'expenses.settlementDeleteQueued'])
  })
})
