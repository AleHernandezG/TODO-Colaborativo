import { useMemo } from 'react'

import { useCommunityMembers } from '@/features/community'
import { useReads } from '@/shared/hooks/use-reads'

import { calculateBalances, calculateMinTransfers } from '../../domain/calculate-balances'
import type { DebtTransfer } from '../../domain/expense'
import { useExpenses } from './use-expenses'
import { useSettlements } from './use-settlements'

export function useExpenseSummary(communityId: string) {
  const membersQuery = useCommunityMembers(communityId, { includeArchived: true })
  const expensesQuery = useExpenses(communityId)
  const settlementsQuery = useSettlements(communityId)
  const reads = useReads([expensesQuery, settlementsQuery, membersQuery])

  const members = membersQuery.data
  const expenses = expensesQuery.data
  const settlements = settlementsQuery.data

  const balances = useMemo(
    () => calculateBalances(members ?? [], expenses ?? [], settlements ?? []),
    [members, expenses, settlements],
  )
  const totalSpentCents = useMemo(
    () => (expenses ?? []).reduce((sum, expense) => sum + expense.amountCents, 0),
    [expenses],
  )

  const selfId = members?.find((member) => member.isSelf)?.id ?? null
  const transfers = useMemo(() => {
    const involvesMe = ({ fromMemberId, toMemberId }: DebtTransfer) =>
      fromMemberId === selfId || toMemberId === selfId
    const all = calculateMinTransfers(balances)
    return [...all.filter(involvesMe), ...all.filter((transfer) => !involvesMe(transfer))]
  }, [balances, selfId])

  return {
    reads,
    transfers,
    totalSpentCents,
    selfId,
    myBalanceCents: balances.find((balance) => balance.memberId === selfId)?.netBalanceCents ?? 0,
    isEmpty: expenses?.length === 0 && settlements?.length === 0,
  }
}
