import { onlineManager, QueryClient } from '@tanstack/react-query'

import { useDeletingRowsStore } from '../../stores/deleting-rows-store'
import { expenseMutationKeys } from '../expense-mutations'
import { hasExpenseDeletesAwaitingUndo } from '../pending-deletes'

const client = new QueryClient({ defaultOptions: { mutations: { gcTime: Infinity } } })

afterEach(() => {
  onlineManager.setOnline(true)
  client.clear()
  useDeletingRowsStore.setState({ ids: [] })
})

describe('hasExpenseDeletesAwaitingUndo', () => {
  it.each([
    ['gasto', expenseMutationKeys.removeExpense, { expenseId: 'x1' }],
    ['pago', expenseMutationKeys.removeSettlement, { settlementId: 'x1' }],
  ])('deja de esperar al %s cuando su borrado está en la cola', (_name, mutationKey, variables) => {
    useDeletingRowsStore.getState().markDeleting('x1')
    expect(hasExpenseDeletesAwaitingUndo(client)).toBe(true)

    onlineManager.setOnline(false)
    void client
      .getMutationCache()
      .build(client, { mutationKey, mutationFn: async () => undefined })
      .execute(variables as never)
    expect(hasExpenseDeletesAwaitingUndo(client)).toBe(false)
  })
})
