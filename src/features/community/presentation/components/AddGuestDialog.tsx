import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { View } from 'react-native'

import { useLargeText } from '@/shared/hooks/use-large-text'
import { useSlowPending } from '@/shared/hooks/use-slow-pending'
import { useSnackbar } from '@/shared/hooks/use-snackbar'
import { useSyncStatus } from '@/shared/hooks/use-sync-status'
import { Dialog } from '@/shared/ui/Dialog'
import { Input } from '@/shared/ui/Input'

import { useAddGuest } from '../hooks/use-add-guest'
import { useMemberChangeFailure } from '../hooks/use-member-change-failure'
import { DialogProblem } from './DialogProblem'

type AddGuestDialogProps = {
  communityId: string
  onDismiss: () => void
}

export function AddGuestDialog({ communityId, onDismiss }: AddGuestDialogProps) {
  const { t } = useTranslation()
  const largeText = useLargeText()
  const { online } = useSyncStatus()
  const showSnackbar = useSnackbar()
  const failure = useMemberChangeFailure(communityId)
  const addGuest = useAddGuest(communityId)
  const waitingLong = useSlowPending(addGuest.isPending)
  const [name, setName] = useState('')
  const [problem, setProblem] = useState<string | null>(null)

  const trimmed = name.trim()
  const isValid = trimmed.length >= 1 && trimmed.length <= 40

  const confirm = () => {
    if (!isValid || addGuest.isPending) {
      return
    }
    if (!online) {
      setProblem(t('members.errors.offline'))
      return
    }
    setProblem(null)
    addGuest.mutate(trimmed, {
      onSuccess: () => {
        onDismiss()
        showSnackbar(t('members.guestAdded', { name: trimmed }))
      },
      onError: (cause) => setProblem(failure(cause, t('members.errors.addGuestFailed'))),
    })
  }

  return (
    <Dialog
      stacked={largeText}
      visible
      dismissable={!addGuest.isPending}
      title={t('members.addGuestTitle')}
      onDismiss={onDismiss}
      confirmLabel={t('members.addGuestConfirm')}
      onConfirm={confirm}
      confirmDisabled={!isValid}
      confirmLoading={addGuest.isPending}
      confirmLoadingLabel={waitingLong ? t('members.pin.waiting') : undefined}
      cancelLabel={t('common.cancel')}
      cancelDisabled={addGuest.isPending}
    >
      <View className="gap-3">
        <Input
          label={t('members.guestNameLabel')}
          placeholder={t('members.guestNamePlaceholder')}
          value={name}
          onChangeText={(text) => {
            setName(text)
            setProblem(null)
          }}
          autoCapitalize="words"
          autoFocus
          maxLength={40}
          returnKeyType="done"
          onSubmitEditing={confirm}
        />
        <DialogProblem message={problem} />
      </View>
    </Dialog>
  )
}
