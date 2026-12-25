import { useTranslation } from 'react-i18next'
import { Text, View } from 'react-native'

import type { CommunityMember } from '@/features/community'
import { Button } from '@/shared/ui/Button'
import { PickerDialog } from '@/shared/ui/PickerDialog'
import { tabularNums } from '@/theme'

import type { Settlement } from '../../domain/expense'
import { formatCents } from '../../domain/money'
import { useDateLabels } from '../hooks/use-date-labels'
import { useMemberNames } from '../hooks/use-member-name'

type SettlementDialogProps = {
  settlement: Settlement
  members: CommunityMember[]
  own: boolean
  onDelete: () => void
  onDismiss: () => void
}

export function SettlementDialog({
  settlement,
  members,
  own,
  onDelete,
  onDismiss,
}: SettlementDialogProps) {
  const { t } = useTranslation()
  const { longDate } = useDateLabels()
  const { settlementText } = useMemberNames(members)

  return (
    <PickerDialog
      visible
      title={t('expenses.settlementKind')}
      onDismiss={onDismiss}
      closeLabel={t('common.close')}
    >
      <View className="gap-3">
        <Text
          style={tabularNums}
          className="text-3xl font-bold text-content dark:text-content-dark"
        >
          {formatCents(settlement.amountCents, settlement.currency)}
        </Text>
        <Text className="text-base text-content dark:text-content-dark">
          {t('expenses.onDate', {
            text: settlementText(settlement),
            date: longDate(settlement.createdAt),
          })}
        </Text>
        {own ? (
          <Button
            label={t('expenses.deleteSettlement')}
            icon="delete"
            variant="danger"
            onPress={() => {
              onDelete()
              onDismiss()
            }}
            accessibilityHint={t('expenses.undoHint')}
          />
        ) : (
          <Text className="text-sm text-muted dark:text-muted-dark">
            {t('expenses.onlyOwnerDeletesSettlement')}
          </Text>
        )}
      </View>
    </PickerDialog>
  )
}
