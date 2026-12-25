import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { View } from 'react-native'

import { useSlowPending } from '@/shared/hooks/use-slow-pending'
import { useSnackbar } from '@/shared/hooks/use-snackbar'
import { useSyncStatus } from '@/shared/hooks/use-sync-status'
import { Button } from '@/shared/ui/Button'
import { PickerDialog } from '@/shared/ui/PickerDialog'

import type { CommunityMember } from '../../domain/community-repository'
import { canResetPin, canToggleAdmin } from '../../domain/member-actions'
import { useMemberChangeFailure } from '../hooks/use-member-change-failure'
import { useSetMemberAdmin } from '../hooks/use-set-member-admin'
import { DialogProblem } from './DialogProblem'

type MemberOptionsDialogProps = {
  communityId: string
  viewer: CommunityMember | undefined
  member: CommunityMember
  onResetPin: () => void
  onRemove: () => void
  onDismiss: () => void
}

export function MemberOptionsDialog({
  communityId,
  viewer,
  member,
  onResetPin,
  onRemove,
  onDismiss,
}: MemberOptionsDialogProps) {
  const { t } = useTranslation()
  const { online } = useSyncStatus()
  const showSnackbar = useSnackbar()
  const failure = useMemberChangeFailure(communityId)
  const setMemberAdmin = useSetMemberAdmin(communityId)
  const pending = setMemberAdmin.isPending
  const waitingLong = useSlowPending(pending)
  const [problem, setProblem] = useState<string | null>(null)
  const name = member.username

  const toggleAdmin = () => {
    if (!online) {
      setProblem(t('members.errors.offline'))
      return
    }
    setProblem(null)
    const isAdmin = !member.isAdmin
    setMemberAdmin.mutate(
      { memberId: member.id, isAdmin },
      {
        onSuccess: () => {
          onDismiss()
          showSnackbar(t(isAdmin ? 'members.madeAdmin' : 'members.removedAdmin', { name }))
        },
        onError: (cause) => setProblem(failure(cause, t('members.errors.roleFailed'))),
      },
    )
  }

  return (
    <PickerDialog
      visible
      title={name}
      onDismiss={onDismiss}
      closeLabel={t('common.close')}
      closeDisabled={pending}
    >
      <View className="gap-4">
        <DialogProblem message={problem} />
        {canToggleAdmin(viewer, member) || canResetPin(viewer, member) ? (
          <View className="gap-3">
            {canToggleAdmin(viewer, member) ? (
              <Button
                label={t(member.isAdmin ? 'members.removeAdmin' : 'members.makeAdmin', { name })}
                icon="shieldPerson"
                variant="secondary"
                size="sm"
                onPress={toggleAdmin}
                loading={pending}
                loadingLabel={waitingLong ? t('members.pin.waiting') : undefined}
              />
            ) : null}
            {canResetPin(viewer, member) ? (
              <Button
                label={t('members.resetPinOf', { name })}
                icon="lockReset"
                variant="secondary"
                size="sm"
                onPress={onResetPin}
                disabled={pending}
              />
            ) : null}
          </View>
        ) : null}
        <Button
          label={t('members.removeMember', { name })}
          icon="personRemove"
          variant="danger"
          size="sm"
          onPress={onRemove}
          disabled={pending}
        />
      </View>
    </PickerDialog>
  )
}
