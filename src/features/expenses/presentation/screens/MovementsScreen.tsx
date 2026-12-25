import { Redirect, useRouter } from 'expo-router'
import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { RefreshControl, SectionList, Text } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'

import { useActiveCommunityStore, useCommunityMembers } from '@/features/community'
import { useSessionStore } from '@/features/session'
import { usePullToRefresh } from '@/shared/hooks/use-pull-to-refresh'
import { useReads } from '@/shared/hooks/use-reads'
import { useReadsConnection } from '@/shared/hooks/use-reads-connection'
import { EmptyState } from '@/shared/ui/EmptyState'
import { ReadsError, ReadsGate } from '@/shared/ui/ReadsGate'
import { ScreenHeader } from '@/shared/ui/ScreenHeader'
import { StatusStrip } from '@/shared/ui/StatusStrip'

import type { Settlement } from '../../domain/expense'
import type { Movement } from '../../domain/movements'
import { toMovements } from '../../domain/movements'
import { isOwnSettlement } from '../../domain/ownership'
import { MovementRow } from '../components/MovementRow'
import { SettlementDialog } from '../components/SettlementDialog'
import { useDateLabels } from '../hooks/use-date-labels'
import { useDeleteSettlement } from '../hooks/use-delete-settlement'
import { useExpenses } from '../hooks/use-expenses'
import { useGoBack } from '../hooks/use-go-back'
import { useQueuedExpenseIds } from '../hooks/use-queued-expense-ids'
import { useSettlements } from '../hooks/use-settlements'
import { useExpensesChannelStatus } from '../stores/expenses-channel-store'

type MonthSection = { title: string; data: Movement[] }

export function MovementsScreen() {
  const membership = useActiveCommunityStore((state) => state.membership)

  if (!membership) {
    return <Redirect href="/" />
  }

  return <MovementsList key={membership.community.id} communityId={membership.community.id} />
}

function MovementsList({ communityId }: { communityId: string }) {
  const { t } = useTranslation()
  const router = useRouter()
  const goBack = useGoBack('/expenses')
  const { monthOf } = useDateLabels()
  const membersQuery = useCommunityMembers(communityId, { includeArchived: true })
  const expensesQuery = useExpenses(communityId)
  const settlementsQuery = useSettlements(communityId)
  const reads = useReads([expensesQuery, settlementsQuery, membersQuery])
  const connection = useReadsConnection(useExpensesChannelStatus(communityId), reads)
  const pull = usePullToRefresh(reads.refetch, reads.isFetching)
  const queuedIds = useQueuedExpenseIds(communityId)
  const authUserId = useSessionStore((state) => state.session?.userId ?? null)
  const removeSettlement = useDeleteSettlement(communityId)
  const [opened, setOpened] = useState<Settlement | null>(null)

  const members = membersQuery.data ?? []
  const ready = reads.phase === 'ready'
  const sections = useMemo(() => {
    const months: MonthSection[] = []
    if (!ready) {
      return months
    }
    for (const movement of toMovements(expensesQuery.data ?? [], settlementsQuery.data ?? [])) {
      const title = monthOf(movement.at)
      const current = months[months.length - 1]
      if (current?.title === title) {
        current.data.push(movement)
      } else {
        months.push({ title, data: [movement] })
      }
    }
    return months
  }, [ready, expensesQuery.data, settlementsQuery.data, monthOf])

  return (
    <SafeAreaView
      importantForAccessibility={opened === null ? 'auto' : 'no-hide-descendants'}
      className="flex-1 bg-background dark:bg-background-dark"
    >
      <ScreenHeader title={t('expenses.allTitle')} backLabel={t('expenses.back')} onBack={goBack} />
      <StatusStrip status={connection.status} code={connection.code} />

      <SectionList<Movement, MonthSection>
        sections={sections}
        keyExtractor={(movement) => movement.id}
        stickySectionHeadersEnabled={false}
        contentContainerClassName="grow pb-6"
        refreshControl={<RefreshControl refreshing={pull.refreshing} onRefresh={pull.onRefresh} />}
        renderSectionHeader={({ section }) => (
          <Text
            accessibilityRole="header"
            className="px-4 pb-1 pt-4 text-base font-semibold text-content dark:text-content-dark"
          >
            {section.title}
          </Text>
        )}
        renderItem={({ item }) => (
          <MovementRow
            movement={item}
            members={members}
            queued={queuedIds.has(item.id)}
            onOpen={() => {
              if (item.kind === 'settlement') {
                setOpened(item.settlement)
                return
              }
              router.push({ pathname: '/expenses/[id]', params: { id: item.id } })
            }}
          />
        )}
        ListHeaderComponent={
          connection.staleError ? (
            <ReadsError
              error={connection.staleError}
              message={t('expenses.loadError')}
              reads={reads}
            />
          ) : null
        }
        ListEmptyComponent={
          <ReadsGate
            reads={reads}
            loading={t('expenses.loading')}
            failed={t('expenses.loadError')}
            offline={t('expenses.noCachedExpenses')}
          >
            <EmptyState title={t('expenses.emptyTitle')} message={t('expenses.emptyHistoryHint')} />
          </ReadsGate>
        }
      />

      {opened ? (
        <SettlementDialog
          settlement={opened}
          members={members}
          own={isOwnSettlement(opened, authUserId)}
          onDelete={() => removeSettlement(opened)}
          onDismiss={() => setOpened(null)}
        />
      ) : null}
    </SafeAreaView>
  )
}
