import { useTranslation } from 'react-i18next'
import { Text, View } from 'react-native'

import type { CommunityMember } from '@/features/community'
import { useLargeText } from '@/shared/hooks/use-large-text'
import { Icon } from '@/shared/ui/Icon'
import { ListRow } from '@/shared/ui/ListRow'
import { tabularNums } from '@/theme'

import { formatCents } from '../../domain/money'
import type { Movement } from '../../domain/movements'
import { useDateLabels } from '../hooks/use-date-labels'
import { useMemberNames } from '../hooks/use-member-name'

type MovementRowProps = {
  movement: Movement
  members: CommunityMember[]
  queued: boolean
  onOpen: () => void
}

export function MovementRow({ movement, members, queued, onOpen }: MovementRowProps) {
  const { t } = useTranslation()
  const largeText = useLargeText()
  const { shortDate } = useDateLabels()
  const { paidBy, settlementText } = useMemberNames(members)

  const isExpense = movement.kind === 'expense'
  const title = isExpense ? movement.expense.description : settlementText(movement.settlement)
  const kind = isExpense ? paidBy(movement.expense.paidByMemberId) : t('expenses.settlementKind')
  const { amountCents, currency } = isExpense ? movement.expense : movement.settlement
  const amount = formatCents(amountCents, currency)
  const subtitle = `${kind} · ${shortDate(movement.at)}`
  const queuedText = queued ? t('expenses.queued') : null

  return (
    <ListRow
      title={title}
      note={queuedText ? { icon: 'hourglass', text: queuedText } : undefined}
      subtitle={subtitle}
      leading={
        <View className="h-11 w-11 items-center justify-center rounded-sm border border-line bg-surface dark:border-line-dark dark:bg-surface-dark">
          <Icon name={isExpense ? 'receipt' : 'settlement'} color="textMuted" />
        </View>
      }
      stacked={largeText}
      trailing={
        <Text
          style={tabularNums}
          className="text-lg font-semibold text-content dark:text-content-dark"
        >
          {amount}
        </Text>
      }
      onPress={onOpen}
      accessibilityLabel={[title, amount, subtitle, queuedText].filter(Boolean).join(', ')}
      accessibilityHint={t(isExpense ? 'expenses.openExpenseHint' : 'expenses.openSettlementHint')}
    />
  )
}
