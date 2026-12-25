import { Redirect, useLocalSearchParams, useRouter } from 'expo-router'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { ScrollView, Text, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'

import type { CommunityMember } from '@/features/community'
import { useActiveCommunityStore, useCommunityMembers } from '@/features/community'
import { useSessionStore } from '@/features/session'
import { useReads } from '@/shared/hooks/use-reads'
import { useReadsConnection } from '@/shared/hooks/use-reads-connection'
import { ActionBar } from '@/shared/ui/ActionBar'
import { Button } from '@/shared/ui/Button'
import { EmptyState } from '@/shared/ui/EmptyState'
import { Icon } from '@/shared/ui/Icon'
import { ListRow } from '@/shared/ui/ListRow'
import { ReadsError, ReadsGate } from '@/shared/ui/ReadsGate'
import { ScreenHeader } from '@/shared/ui/ScreenHeader'
import { StatusStrip } from '@/shared/ui/StatusStrip'
import { tabularNums } from '@/theme'

import type { Expense } from '../../domain/expense'
import { formatCents } from '../../domain/money'
import { isOwnExpense } from '../../domain/ownership'
import { useDateLabels } from '../hooks/use-date-labels'
import { useDeleteExpense } from '../hooks/use-delete-expense'
import { useExpenses } from '../hooks/use-expenses'
import { useGoBack } from '../hooks/use-go-back'
import { useMemberNames } from '../hooks/use-member-name'
import { useQueuedExpenseIds } from '../hooks/use-queued-expense-ids'
import { useExpensesChannelStatus } from '../stores/expenses-channel-store'

export function ExpenseDetailScreen() {
  const membership = useActiveCommunityStore((state) => state.membership)
  const { id } = useLocalSearchParams<{ id: string }>()

  if (!membership) {
    return <Redirect href="/" />
  }

  return (
    <ExpenseDetail
      key={membership.community.id}
      communityId={membership.community.id}
      expenseId={id}
    />
  )
}

function ExpenseDetail({ communityId, expenseId }: { communityId: string; expenseId: string }) {
  const { t } = useTranslation()
  const router = useRouter()
  const goBack = useGoBack('/expenses')
  const membersQuery = useCommunityMembers(communityId, { includeArchived: true })
  const expensesQuery = useExpenses(communityId)
  const reads = useReads([expensesQuery, membersQuery])
  const connection = useReadsConnection(useExpensesChannelStatus(communityId), reads)
  const queuedIds = useQueuedExpenseIds(communityId)
  const authUserId = useSessionStore((state) => state.session?.userId ?? null)
  const removeExpense = useDeleteExpense(communityId)
  const [justDeleted, setJustDeleted] = useState<Expense | null>(null)

  const expense = expensesQuery.data?.find((candidate) => candidate.id === expenseId) ?? justDeleted
  const ready = reads.phase === 'ready'

  return (
    <SafeAreaView className="flex-1 bg-background dark:bg-background-dark">
      <ScreenHeader
        title={t('expenses.detailTitle')}
        backLabel={t('expenses.back')}
        onBack={goBack}
      />
      <StatusStrip status={connection.status} code={connection.code} />

      <ScrollView className="flex-1" contentContainerClassName="grow pb-6">
        <ReadsGate
          reads={reads}
          loading={t('expenses.loadingExpense')}
          failed={t('expenses.expenseError')}
          offline={t('expenses.noCachedExpenses')}
        >
          {connection.staleError ? (
            <ReadsError
              error={connection.staleError}
              message={t('expenses.expenseError')}
              reads={reads}
            />
          ) : null}
          {expense ? (
            <ExpenseBody
              expense={expense}
              members={membersQuery.data ?? []}
              queued={queuedIds.has(expense.id)}
              own={isOwnExpense(expense, authUserId)}
            />
          ) : (
            <EmptyState
              title={t('expenses.goneTitle')}
              message={t('expenses.goneHint')}
              action={{
                label: t('expenses.seeAll'),
                icon: 'history',
                onPress: () => router.replace('/expenses/history'),
              }}
            />
          )}
        </ReadsGate>
      </ScrollView>

      {ready && expense && isOwnExpense(expense, authUserId) ? (
        <ActionBar>
          <Button
            label={t('expenses.deleteExpense')}
            icon="delete"
            variant="danger"
            disabled={justDeleted !== null}
            onPress={() => {
              setJustDeleted(expense)
              removeExpense(expense)
              goBack()
            }}
            accessibilityHint={t('expenses.undoHint')}
          />
        </ActionBar>
      ) : null}
    </SafeAreaView>
  )
}

type ExpenseBodyProps = {
  expense: Expense
  members: CommunityMember[]
  queued: boolean
  own: boolean
}

function ExpenseBody({ expense, members, queued, own }: ExpenseBodyProps) {
  const { t } = useTranslation()
  const { longDate } = useDateLabels()
  const { labelOf, noteOf, paidBy } = useMemberNames(members)

  return (
    <>
      <View className="gap-2 p-4">
        <Text
          style={tabularNums}
          className="text-4xl font-bold text-content dark:text-content-dark"
        >
          {formatCents(expense.amountCents, expense.currency)}
        </Text>
        <Text
          accessibilityRole="header"
          className="text-xl font-semibold text-content dark:text-content-dark"
        >
          {expense.description}
        </Text>
        {queued ? (
          <View className="flex-row items-center gap-1">
            <Icon name="hourglass" color="textMuted" />
            <Text className="flex-1 text-sm text-muted dark:text-muted-dark">
              {t('expenses.queued')}
            </Text>
          </View>
        ) : null}
        <Text className="text-base text-muted dark:text-muted-dark">
          {`${paidBy(expense.paidByMemberId)} · ${longDate(expense.createdAt)}`}
        </Text>
        <Text
          accessibilityRole="header"
          className="pt-2 text-base font-semibold text-content dark:text-content-dark"
        >
          {t('expenses.splitBetween', { count: expense.shares.length })}
        </Text>
      </View>

      {expense.shares.map(({ id, memberId, shareCents }) => {
        const share = formatCents(shareCents, expense.currency)
        return (
          <ListRow
            key={id}
            title={labelOf(memberId)}
            subtitle={noteOf(memberId)}
            accessibilityLabel={[labelOf(memberId), noteOf(memberId), share]
              .filter(Boolean)
              .join(', ')}
            trailing={
              <Text
                accessibilityElementsHidden
                importantForAccessibility="no"
                style={tabularNums}
                className="text-base text-content dark:text-content-dark"
              >
                {share}
              </Text>
            }
          />
        )
      })}

      {own ? null : (
        <Text className="p-4 text-sm text-muted dark:text-muted-dark">
          {t('expenses.onlyOwnerDeletesExpense')}
        </Text>
      )}
    </>
  )
}
