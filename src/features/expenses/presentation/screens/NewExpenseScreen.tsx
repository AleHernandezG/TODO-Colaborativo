import { Redirect } from 'expo-router'
import { type ReactNode, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { ScrollView, Text, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'

import type { CommunityMember } from '@/features/community'
import { useActiveCommunityStore, useCommunityMembers } from '@/features/community'
import { useReads } from '@/shared/hooks/use-reads'
import { useReadsConnection } from '@/shared/hooks/use-reads-connection'
import { useSnackbar } from '@/shared/hooks/use-snackbar'
import { useSyncStatus } from '@/shared/hooks/use-sync-status'
import { ActionBar } from '@/shared/ui/ActionBar'
import { Button } from '@/shared/ui/Button'
import { CheckboxMark } from '@/shared/ui/Checkbox'
import { Input } from '@/shared/ui/Input'
import { ListRow } from '@/shared/ui/ListRow'
import { ReadsError, ReadsGate } from '@/shared/ui/ReadsGate'
import { ScreenHeader } from '@/shared/ui/ScreenHeader'
import { SelectField } from '@/shared/ui/SelectField'
import { StatusStrip } from '@/shared/ui/StatusStrip'
import { tabularNums } from '@/theme'

import { formatCents, parseCurrencyToCents, splitEvenly } from '../../domain/money'
import { PayerDialog } from '../components/PayerDialog'
import { useCreateExpense } from '../hooks/use-create-expense'
import { useGoBack } from '../hooks/use-go-back'
import { useMemberNames } from '../hooks/use-member-name'
import { useExpensesChannelStatus } from '../stores/expenses-channel-store'

export function NewExpenseScreen() {
  const membership = useActiveCommunityStore((state) => state.membership)

  if (!membership) {
    return <Redirect href="/" />
  }

  return <NewExpense key={membership.community.id} communityId={membership.community.id} />
}

function NewExpense({ communityId }: { communityId: string }) {
  const { t } = useTranslation()
  const goBack = useGoBack('/expenses')
  const membersQuery = useCommunityMembers(communityId, { includeArchived: true })
  const reads = useReads([membersQuery])
  const connection = useReadsConnection(useExpensesChannelStatus(communityId), reads)
  const members = useMemo(
    () => (membersQuery.data ?? []).filter((member) => !member.removedAt),
    [membersQuery.data],
  )

  return (
    <SafeAreaView className="flex-1 bg-background dark:bg-background-dark">
      <ScreenHeader
        title={t('expenses.newExpense')}
        backLabel={t('expenses.back')}
        onBack={goBack}
      />
      <StatusStrip status={connection.status} code={connection.code} />
      <ReadsGate
        reads={reads}
        loading={t('expenses.loadingMembers')}
        failed={t('expenses.membersError')}
        offline={t('expenses.noCachedMembers')}
      >
        <NewExpenseForm
          communityId={communityId}
          members={members}
          notice={
            connection.staleError ? (
              <ReadsError
                error={connection.staleError}
                message={t('expenses.membersError')}
                reads={reads}
              />
            ) : null
          }
          onSaved={goBack}
        />
      </ReadsGate>
    </SafeAreaView>
  )
}

type NewExpenseFormProps = {
  communityId: string
  members: CommunityMember[]
  notice: ReactNode
  onSaved: () => void
}

type FormErrors = { amount?: string; description?: string; split?: string }

function NewExpenseForm({ communityId, members, notice, onSaved }: NewExpenseFormProps) {
  const { t } = useTranslation()
  const { online } = useSyncStatus()
  const showSnackbar = useSnackbar()
  const { mutate: createExpense } = useCreateExpense(communityId)
  const { labelOf, noteOf } = useMemberNames(members)

  const [amountText, setAmountText] = useState('')
  const [description, setDescription] = useState('')
  const [chosenPayerId, setChosenPayerId] = useState<string | null>(null)
  const [excludedIds, setExcludedIds] = useState<string[]>([])
  const [choosingPayer, setChoosingPayer] = useState(false)
  const [errors, setErrors] = useState<FormErrors>({})
  const [saved, setSaved] = useState(false)

  const payer =
    members.find((member) => member.id === chosenPayerId) ??
    members.find((member) => member.isSelf) ??
    members[0]
  const participantIds = members
    .map((member) => member.id)
    .filter((id) => !excludedIds.includes(id))
  const amountCents = parseCurrencyToCents(amountText)
  const shares = amountCents ? splitEvenly(amountCents, participantIds) : {}

  const toggle = (memberId: string) => {
    setErrors((current) => ({ ...current, split: undefined }))
    setExcludedIds((current) =>
      current.includes(memberId) ? current.filter((id) => id !== memberId) : [...current, memberId],
    )
  }

  const splitError = () => {
    if (participantIds.length === 0) {
      return t('expenses.errors.noParticipants')
    }
    return Object.values(shares).some((shareCents) => shareCents === 0)
      ? t('expenses.errors.shareTooSmall')
      : undefined
  }

  const save = () => {
    const trimmed = description.trim()
    const found: FormErrors = {
      amount: amountCents ? undefined : t('expenses.errors.invalidAmount'),
      description: trimmed ? undefined : t('expenses.errors.descriptionRequired'),
      split: splitError(),
    }
    setErrors(found)

    if (!amountCents || !payer || Object.values(found).some(Boolean)) {
      return
    }

    setSaved(true)
    createExpense({
      itemId: null,
      paidByMemberId: payer.id,
      amountCents,
      description: trimmed,
      shares: Object.entries(shares).map(([memberId, shareCents]) => ({ memberId, shareCents })),
    })
    if (!online) {
      showSnackbar(t('expenses.expenseQueued', { description: trimmed }))
    }
    onSaved()
  }

  return (
    <View
      importantForAccessibility={choosingPayer ? 'no-hide-descendants' : 'auto'}
      className="flex-1"
    >
      <ScrollView
        className="flex-1"
        contentContainerClassName="pb-6"
        keyboardShouldPersistTaps="handled"
      >
        {notice}
        <View className="gap-4 p-4">
          <Input
            label={t('expenses.amountLabel')}
            value={amountText}
            onChangeText={(text) => {
              setAmountText(text)
              setErrors((current) => ({ ...current, amount: undefined, split: undefined }))
            }}
            error={errors.amount}
            keyboardType="decimal-pad"
            size="lg"
            suffix="€"
          />
          <Input
            label={t('expenses.descriptionLabel')}
            placeholder={t('expenses.descriptionPlaceholder')}
            value={description}
            onChangeText={(text) => {
              setDescription(text)
              setErrors((current) => ({ ...current, description: undefined }))
            }}
            error={errors.description}
          />
          {payer ? (
            <SelectField
              label={t('expenses.payerLabel')}
              value={labelOf(payer.id)}
              onPress={() => setChoosingPayer(true)}
              accessibilityLabel={t('expenses.payerValue', { name: labelOf(payer.id) })}
              accessibilityHint={t('expenses.payerHint')}
            />
          ) : null}
          <Text
            accessibilityRole="header"
            className="text-base font-semibold text-content dark:text-content-dark"
          >
            {t('expenses.splitLabel')}
          </Text>
          {errors.split ? (
            <Text
              accessibilityLiveRegion="polite"
              className="text-sm text-danger dark:text-danger-dark"
            >
              {errors.split}
            </Text>
          ) : null}
        </View>

        {members.map(({ id }) => {
          const checked = !excludedIds.includes(id)
          const share = checked && amountCents ? formatCents(shares[id] ?? 0) : null
          const spokenShare = checked ? share : t('expenses.shareNone')
          return (
            <ListRow
              key={id}
              title={labelOf(id)}
              subtitle={noteOf(id)}
              leading={<CheckboxMark checked={checked} />}
              trailing={
                <Text
                  style={tabularNums}
                  className={`text-base ${
                    share
                      ? 'text-content dark:text-content-dark'
                      : 'text-muted dark:text-muted-dark'
                  }`}
                >
                  {share ?? '—'}
                </Text>
              }
              onPress={() => toggle(id)}
              accessibilityRole="checkbox"
              accessibilityState={{ checked }}
              accessibilityLabel={[labelOf(id), noteOf(id), spokenShare].filter(Boolean).join(', ')}
            />
          )
        })}
      </ScrollView>

      <ActionBar>
        <Button label={t('expenses.saveExpense')} onPress={save} disabled={saved} />
      </ActionBar>

      {choosingPayer && payer ? (
        <PayerDialog
          members={members}
          payerId={payer.id}
          onSelect={setChosenPayerId}
          onDismiss={() => setChoosingPayer(false)}
        />
      ) : null}
    </View>
  )
}
