import { useTranslation } from 'react-i18next'

import { useLargeText } from '@/shared/hooks/use-large-text'
import { Avatar } from '@/shared/ui/Avatar'
import { Button } from '@/shared/ui/Button'
import { ListRow } from '@/shared/ui/ListRow'

import type { DebtTransfer } from '../../domain/expense'
import { useDebtTexts } from '../hooks/use-debt-texts'

type DebtRowProps = {
  transfer: DebtTransfer
  selfId: string | null
  onSettle: () => void
}

export function DebtRow({ transfer, selfId, onSettle }: DebtRowProps) {
  const { t } = useTranslation()
  const largeText = useLargeText()
  const { name, debt, settleLabel } = useDebtTexts(transfer, selfId)

  return (
    <ListRow
      title={name}
      subtitle={debt}
      subtitleSize="base"
      leading={<Avatar name={name} />}
      stacked={largeText}
      accessibilityLabel={`${name}, ${debt}`}
      trailing={
        <Button
          label={t('expenses.settle')}
          onPress={onSettle}
          variant="secondary"
          size="sm"
          fullWidth={largeText}
          accessibilityLabel={settleLabel}
        />
      }
    />
  )
}
