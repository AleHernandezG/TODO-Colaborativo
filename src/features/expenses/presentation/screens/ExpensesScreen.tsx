import { Redirect, useRouter } from 'expo-router'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { RefreshControl, ScrollView, Text, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'

import type { Membership } from '@/features/community'
import { CommunityHeader, useActiveCommunityStore } from '@/features/community'
import { usePullToRefresh } from '@/shared/hooks/use-pull-to-refresh'
import { useReadsConnection } from '@/shared/hooks/use-reads-connection'
import { ActionBar } from '@/shared/ui/ActionBar'
import { Button } from '@/shared/ui/Button'
import { EmptyState } from '@/shared/ui/EmptyState'
import { ReadsError, ReadsGate } from '@/shared/ui/ReadsGate'
import { StatusStrip } from '@/shared/ui/StatusStrip'
import { UpdateStrip } from '@/shared/ui/UpdateStrip'
import { tabularNums } from '@/theme'

import type { DebtTransfer } from '../../domain/expense'
import { formatCents } from '../../domain/money'
import { BalanceSummaryCard } from '../components/BalanceSummaryCard'
import { DebtRow } from '../components/DebtRow'
import { SettleDebtDialog } from '../components/SettleDebtDialog'
import { useExpenseSummary } from '../hooks/use-expense-summary'
import { useExpensesRealtime } from '../hooks/use-expenses-realtime'
import { useQueuedExpenseIds } from '../hooks/use-queued-expense-ids'

export function ExpensesScreen() {
  const membership = useActiveCommunityStore((state) => state.membership)

  if (!membership) {
    return <Redirect href="/" />
  }

  return <ExpensesSummary key={membership.community.id} membership={membership} />
}

function ExpensesSummary({ membership }: { membership: Membership }) {
  const communityId = membership.community.id
  const { t } = useTranslation()
  const router = useRouter()
  const { reads, transfers, myBalanceCents, totalSpentCents, selfId, isEmpty } =
    useExpenseSummary(communityId)
  const connection = useReadsConnection(useExpensesRealtime(communityId), reads)
  const hasQueuedChanges = useQueuedExpenseIds(communityId).size > 0
  const pull = usePullToRefresh(reads.refetch, reads.isFetching)
  const [settling, setSettling] = useState<DebtTransfer | null>(null)

  return (
    <SafeAreaView
      edges={['top', 'left', 'right']}
      importantForAccessibility={settling === null ? 'auto' : 'no-hide-descendants'}
      className="flex-1 bg-background dark:bg-background-dark"
    >
      <CommunityHeader active={membership} />
      <StatusStrip status={connection.status} code={connection.code} />
      <UpdateStrip />

      <ScrollView
        contentContainerClassName="grow pb-6"
        refreshControl={<RefreshControl refreshing={pull.refreshing} onRefresh={pull.onRefresh} />}
      >
        <ReadsGate
          reads={reads}
          loading={t('expenses.loading')}
          failed={t('expenses.balanceError')}
          offline={t('expenses.noCachedExpenses')}
        >
          {connection.staleError ? (
            <ReadsError
              error={connection.staleError}
              message={t('expenses.loadError')}
              reads={reads}
            />
          ) : null}

          {isEmpty ? (
            <EmptyState title={t('expenses.emptyTitle')} message={t('expenses.emptyHint')} />
          ) : (
            <>
              <View className="gap-4 p-4">
                <BalanceSummaryCard
                  balanceCents={myBalanceCents}
                  hasQueuedChanges={hasQueuedChanges}
                />
                <Text
                  accessibilityRole="header"
                  className="text-xl font-bold text-content dark:text-content-dark"
                >
                  {t('expenses.debtsTitle')}
                </Text>
                {transfers.length === 0 ? (
                  <Text className="text-base text-muted dark:text-muted-dark">
                    {t('expenses.noPendingDebts')}
                  </Text>
                ) : null}
              </View>

              {transfers.map((transfer) => (
                <DebtRow
                  key={`${transfer.fromMemberId}-${transfer.toMemberId}`}
                  transfer={transfer}
                  selfId={selfId}
                  onSettle={() => setSettling(transfer)}
                />
              ))}

              <View className="gap-4 p-4">
                <View accessible className="gap-1">
                  <Text className="text-sm text-muted dark:text-muted-dark">
                    {t('expenses.totalSpent')}
                  </Text>
                  <Text
                    style={tabularNums}
                    className="text-xl font-bold text-content dark:text-content-dark"
                  >
                    {formatCents(totalSpentCents)}
                  </Text>
                </View>
                <Button
                  label={t('expenses.seeAll')}
                  icon="history"
                  variant="text"
                  onPress={() => router.push('/expenses/history')}
                />
              </View>
            </>
          )}
        </ReadsGate>
      </ScrollView>

      <ActionBar>
        <Button
          label={t('expenses.newExpense')}
          icon="add"
          onPress={() => router.push('/expenses/new')}
        />
      </ActionBar>

      {settling ? (
        <SettleDebtDialog
          communityId={communityId}
          transfer={settling}
          selfId={selfId}
          stillOwed={transfers.some(
            (transfer) =>
              transfer.fromMemberId === settling.fromMemberId &&
              transfer.toMemberId === settling.toMemberId &&
              transfer.amountCents === settling.amountCents,
          )}
          onDismiss={() => setSettling(null)}
        />
      ) : null}
    </SafeAreaView>
  )
}
