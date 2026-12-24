import { Redirect, useRouter } from 'expo-router'
import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { ActivityIndicator, RefreshControl, ScrollView, Text, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'

import type { Membership } from '@/features/community'
import { CommunityHeader, useActiveCommunityStore, useCommunityMembers } from '@/features/community'
import { useConnectionState } from '@/shared/hooks/use-connection-state'
import { useFailureMessage } from '@/shared/hooks/use-failure-message'
import { Button } from '@/shared/ui/Button'
import { StatusStrip } from '@/shared/ui/StatusStrip'

import type { DebtTransfer } from '../../domain/expense'
import { toMovements } from '../../domain/movements'
import { BalanceSummaryCard } from '../components/BalanceSummaryCard'
import { DebtTransfersCard } from '../components/DebtTransfersCard'
import { MemberBalanceList } from '../components/MemberBalanceList'
import { MovementRow } from '../components/MovementRow'
import { SettleDebtModal } from '../components/SettleDebtModal'
import { useExpenseSummary } from '../hooks/use-expense-summary'
import { useExpenses } from '../hooks/use-expenses'
import { useExpensesRealtime } from '../hooks/use-expenses-realtime'
import { useSettlements } from '../hooks/use-settlements'

const recentCount = 3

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

  const { data: members = [], refetch: refetchMembers } = useCommunityMembers(communityId)
  const {
    data: expenses = [],
    isLoading,
    isError,
    isPaused,
    error,
    failureReason,
    isFetching,
    refetch,
  } = useExpenses(communityId)
  const {
    data: settlements = [],
    error: settlementsError,
    failureReason: settlementsFailure,
    isFetching: fetchingSettlements,
    refetch: refetchSettlements,
  } = useSettlements(communityId)
  const { balances, myBalance, totalSpentCents, transfers } = useExpenseSummary(communityId)

  const channel = useExpensesRealtime(communityId)
  const connection = useConnectionState({
    channel,
    loading: isFetching || fetchingSettlements,
    loadError: error ?? failureReason ?? settlementsError ?? settlementsFailure,
  })
  const failureMessage = useFailureMessage()

  const [selectedTransfer, setSelectedTransfer] = useState<DebtTransfer | null>(null)

  const movements = useMemo(() => toMovements(expenses, settlements), [expenses, settlements])

  const loadErrorMessage = useMemo(
    () => (isError ? failureMessage(error, t('expenses.loadError')) : ''),
    [isError, error, failureMessage, t],
  )

  const refreshAll = () => {
    void refetch()
    void refetchSettlements()
    void refetchMembers()
  }

  const nothingYet = movements.length === 0 && !isLoading && !isError && !isPaused

  return (
    <SafeAreaView
      edges={['top', 'left', 'right']}
      className="flex-1 bg-background dark:bg-background-dark"
    >
      <CommunityHeader active={membership} />
      <StatusStrip status={connection.status} code={connection.code} />

      <ScrollView
        contentContainerStyle={{ padding: 16, paddingBottom: 24, gap: 16, flexGrow: 1 }}
        refreshControl={
          <RefreshControl
            refreshing={(isFetching || fetchingSettlements) && !isLoading}
            onRefresh={refreshAll}
          />
        }
      >
        {isLoading ? (
          <View
            accessible
            accessibilityLabel={t('expenses.loading')}
            className="flex-1 items-center justify-center gap-3 py-10"
          >
            <ActivityIndicator size="large" />
            <Text className="text-base text-muted dark:text-muted-dark">
              {t('expenses.loading')}
            </Text>
          </View>
        ) : isError && movements.length === 0 ? (
          <View className="flex-1 items-center justify-center gap-4 py-10">
            <Text
              accessibilityLiveRegion="polite"
              className="text-center text-base text-muted dark:text-muted-dark"
            >
              {loadErrorMessage}
            </Text>
            <Button
              label={t('common.retry')}
              onPress={refreshAll}
              variant="secondary"
              fullWidth={false}
            />
          </View>
        ) : isPaused && movements.length === 0 ? (
          <View accessible className="flex-1 items-center justify-center gap-2 py-10">
            <Text className="text-5xl">☁</Text>
            <Text className="text-center text-base text-muted dark:text-muted-dark">
              {t('expenses.noCachedExpenses')}
            </Text>
          </View>
        ) : nothingYet ? (
          <View accessible className="flex-1 items-center justify-center gap-2 py-10">
            <Text className="text-5xl">🧾</Text>
            <Text
              accessibilityRole="header"
              className="text-center text-lg font-semibold text-content dark:text-content-dark"
            >
              {t('expenses.emptyTitle')}
            </Text>
            <Text className="text-center text-base text-muted dark:text-muted-dark">
              {t('expenses.emptyHint')}
            </Text>
          </View>
        ) : (
          <>
            <BalanceSummaryCard myBalance={myBalance} totalSpentCents={totalSpentCents} />

            <DebtTransfersCard transfers={transfers} onSettle={setSelectedTransfer} />

            <MemberBalanceList balances={balances} members={members} />

            <View className="gap-2">
              <Text
                accessibilityRole="header"
                className="text-sm font-semibold uppercase text-muted dark:text-muted-dark"
              >
                {t('expenses.recentMovementsTitle')}
              </Text>

              {movements.slice(0, recentCount).map((movement) => (
                <MovementRow
                  key={movement.id}
                  movement={movement}
                  members={members}
                  onOpen={
                    movement.kind === 'expense'
                      ? () =>
                          router.push({
                            pathname: '/expenses/[id]',
                            params: { id: movement.id },
                          })
                      : undefined
                  }
                />
              ))}

              <Button
                label={t('expenses.seeAllMovements', { count: movements.length })}
                onPress={() => router.push('/expenses/history')}
                variant="secondary"
                size="sm"
              />
            </View>
          </>
        )}
      </ScrollView>

      <View className="border-t border-line px-4 py-3 dark:border-line-dark">
        <Button
          label={t('expenses.addExpenseButton')}
          onPress={() => router.push('/expenses/new')}
        />
      </View>

      <SettleDebtModal
        visible={Boolean(selectedTransfer)}
        onDismiss={() => setSelectedTransfer(null)}
        communityId={communityId}
        transfer={selectedTransfer}
      />
    </SafeAreaView>
  )
}
