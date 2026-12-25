import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Text, View } from 'react-native'

import { useLargeText } from '@/shared/hooks/use-large-text'
import { useSlowPending } from '@/shared/hooks/use-slow-pending'
import { useSnackbar } from '@/shared/hooks/use-snackbar'
import { useSyncStatus } from '@/shared/hooks/use-sync-status'
import { Dialog } from '@/shared/ui/Dialog'

import type { CommunityMember } from '../../domain/community-repository'
import { useMemberChangeFailure } from '../hooks/use-member-change-failure'
import { useRemoveMember } from '../hooks/use-remove-member'
import { DialogProblem } from './DialogProblem'

type ConfirmRemoveMemberDialogProps = {
  communityId: string
  member: CommunityMember
  onDismiss: () => void
}

export function ConfirmRemoveMemberDialog({
  communityId,
  member,
  onDismiss,
}: ConfirmRemoveMemberDialogProps) {
  const { t } = useTranslation()
  const largeText = useLargeText()
  const { online } = useSyncStatus()
  const showSnackbar = useSnackbar()
  const failure = useMemberChangeFailure(communityId)
  const removeMember = useRemoveMember(communityId)
  const waitingLong = useSlowPending(removeMember.isPending)
  const [problem, setProblem] = useState<string | null>(null)
  const name = member.username

  const confirm = () => {
    if (removeMember.isPending) {
      return
    }
    if (!online) {
      setProblem(t('members.errors.offline'))
      return
    }
    setProblem(null)
    removeMember.mutate(member.id, {
      onSuccess: ({ status }) => {
        onDismiss()
        showSnackbar(
          t(status === 'deleted' ? 'members.removed' : 'members.removedKeepingExpenses', { name }),
        )
      },
      onError: (cause) => setProblem(failure(cause, t('members.errors.removeFailed'))),
    })
  }

  return (
    <Dialog
      stacked={largeText}
      visible
      dismissable={!removeMember.isPending}
      title={t('members.deleteTitle', { name })}
      onDismiss={onDismiss}
      confirmLabel={t('members.deleteConfirm')}
      confirmVariant="danger"
      onConfirm={confirm}
      confirmLoading={removeMember.isPending}
      confirmLoadingLabel={waitingLong ? t('members.pin.waiting') : undefined}
      cancelLabel={t('common.cancel')}
      cancelDisabled={removeMember.isPending}
    >
      <View className="gap-3">
        <Text className="text-base text-content dark:text-content-dark">
          {t('members.deleteBody')}
        </Text>
        <DialogProblem message={problem} />
      </View>
    </Dialog>
  )
}
