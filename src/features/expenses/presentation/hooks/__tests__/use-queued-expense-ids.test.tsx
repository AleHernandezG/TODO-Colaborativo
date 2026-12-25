import {
  MutationObserver,
  onlineManager,
  QueryClient,
  QueryClientProvider,
} from '@tanstack/react-query'
import { act, renderHook } from '@testing-library/react-native'
import type { PropsWithChildren } from 'react'

import { expenseMutationKeys } from '../../mutations/expense-mutations'
import { useQueuedExpenseIds } from '../use-queued-expense-ids'

describe('useQueuedExpenseIds', () => {
  afterEach(() => onlineManager.setOnline(true))

  it('marca altas y borrados en cola de esta lista y no los de otra', async () => {
    onlineManager.setOnline(false)
    const client = new QueryClient()
    const wrapper = ({ children }: PropsWithChildren) => (
      <QueryClientProvider client={client}>{children}</QueryClientProvider>
    )
    const queue = (mutationKey: readonly unknown[], variables: unknown) => {
      const observer = new MutationObserver<unknown, Error, unknown>(client, {
        mutationKey: [...mutationKey],
        mutationFn: () => Promise.resolve(null),
      })
      void observer.mutate(variables)
    }

    const { result } = await renderHook(() => useQueuedExpenseIds('home'), { wrapper })
    await act(async () => {
      queue(expenseMutationKeys.addExpense, { communityId: 'home', id: 'e1' })
      queue(expenseMutationKeys.removeExpense, { communityId: 'home', expenseId: 'e2' })
      queue(expenseMutationKeys.addSettlement, { communityId: 'home', id: 's1' })
      queue(expenseMutationKeys.removeSettlement, { communityId: 'home', settlementId: 's2' })
      queue(expenseMutationKeys.addExpense, { communityId: 'work', id: 'e9' })
      await new Promise((resolve) => setTimeout(resolve, 0))
    })

    expect([...result.current].sort()).toEqual(['e1', 'e2', 's1', 's2'])
    client.clear()
  })
})
