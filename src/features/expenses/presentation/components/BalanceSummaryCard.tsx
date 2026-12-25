import { useTranslation } from 'react-i18next'
import { Text, View } from 'react-native'

import { Icon } from '@/shared/ui/Icon'
import { tabularNums } from '@/theme'

import { formatCents } from '../../domain/money'

type BalanceSummaryCardProps = { balanceCents: number; hasQueuedChanges: boolean }

export function BalanceSummaryCard({ balanceCents, hasQueuedChanges }: BalanceSummaryCardProps) {
  const { t } = useTranslation()
  const amount = formatCents(Math.abs(balanceCents))

  let text = t('expenses.settledUp')
  if (balanceCents > 0) {
    text = t('expenses.balanceOwed', { amount })
  } else if (balanceCents < 0) {
    text = t('expenses.balanceOwes', { amount })
  }

  const queuedText = hasQueuedChanges ? t('expenses.balanceQueued') : null

  return (
    <View
      accessible
      accessibilityLabel={[`${t('expenses.balanceLabel')}: ${text}`, queuedText]
        .filter(Boolean)
        .join('. ')}
      className="gap-1 rounded-lg border border-line bg-surface p-4 dark:border-line-dark dark:bg-surface-dark"
    >
      <Text className="text-base text-muted dark:text-muted-dark">
        {t('expenses.balanceLabel')}
      </Text>
      <Text style={tabularNums} className="text-3xl font-bold text-content dark:text-content-dark">
        {text}
      </Text>
      {queuedText ? (
        <View className="flex-row items-center gap-1">
          <Icon name="hourglass" color="textMuted" />
          <Text className="flex-1 text-sm text-muted dark:text-muted-dark">{queuedText}</Text>
        </View>
      ) : null}
    </View>
  )
}
