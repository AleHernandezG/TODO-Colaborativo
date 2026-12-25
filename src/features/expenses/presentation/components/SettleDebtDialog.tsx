import { useTranslation } from 'react-i18next'
import { Text } from 'react-native'

import { useSnackbar } from '@/shared/hooks/use-snackbar'
import { useSyncStatus } from '@/shared/hooks/use-sync-status'
import { Dialog } from '@/shared/ui/Dialog'

import type { DebtTransfer } from '../../domain/expense'
import { useCreateSettlement } from '../hooks/use-create-settlement'
import { useDebtTexts } from '../hooks/use-debt-texts'

type SettleDebtDialogProps = {
  communityId: string
  transfer: DebtTransfer
  selfId: string | null
  stillOwed: boolean
  onDismiss: () => void
}

export function SettleDebtDialog({
  communityId,
  transfer,
  selfId,
  stillOwed,
  onDismiss,
}: SettleDebtDialogProps) {
  const { t } = useTranslation()
  const { mutate: createSettlement } = useCreateSettlement(communityId)
  const { online } = useSyncStatus()
  const showSnackbar = useSnackbar()
  const { title, body } = useDebtTexts(transfer, selfId)

  const confirm = () => {
    if (!stillOwed) {
      onDismiss()
      showSnackbar(t('expenses.debtChanged'))
      return
    }
    createSettlement({
      fromMemberId: transfer.fromMemberId,
      toMemberId: transfer.toMemberId,
      amountCents: transfer.amountCents,
    })
    onDismiss()
    if (!online) {
      showSnackbar(t('expenses.settlementQueued'))
    }
  }

  return (
    <Dialog
      visible
      stacked
      title={title}
      onDismiss={onDismiss}
      confirmLabel={t('expenses.confirmSettle')}
      onConfirm={confirm}
      cancelLabel={t('common.cancel')}
    >
      <Text className="py-2 text-base text-content dark:text-content-dark">{body}</Text>
    </Dialog>
  )
}
