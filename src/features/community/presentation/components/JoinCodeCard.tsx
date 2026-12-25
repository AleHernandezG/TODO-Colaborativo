import { useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import { Text, View } from 'react-native'

import { useErrorSnackbar } from '@/shared/hooks/use-error-snackbar'
import { useFailureMessage } from '@/shared/hooks/use-failure-message'
import { useLargeText } from '@/shared/hooks/use-large-text'
import { useSlowPending } from '@/shared/hooks/use-slow-pending'
import { useSnackbar } from '@/shared/hooks/use-snackbar'
import { useSyncStatus } from '@/shared/hooks/use-sync-status'
import { copyToClipboard, shareText } from '@/shared/lib/share'
import { Button } from '@/shared/ui/Button'
import { Dialog } from '@/shared/ui/Dialog'

import { joinCodeExpiry } from '../../domain/join-code'
import { useJoinCode } from '../hooks/use-join-code'
import { useRotateJoinCode } from '../hooks/use-rotate-join-code'

type JoinCodeCardProps = {
  communityId: string
  communityName: string
  confirmingRotation: boolean
  onConfirmingRotationChange: (confirming: boolean) => void
}

function joinCodeGroups(code: string): string[] {
  const separator = code.indexOf('-') + 1
  return separator > 0 ? [code.slice(0, separator), code.slice(separator)] : [code]
}

export function JoinCodeCard({
  communityId,
  communityName,
  confirmingRotation,
  onConfirmingRotationChange,
}: JoinCodeCardProps) {
  const { t, i18n } = useTranslation()
  const largeText = useLargeText()
  const showSnackbar = useSnackbar()
  const showError = useErrorSnackbar()
  const { data, isError, error } = useJoinCode(communityId)
  const { online } = useSyncStatus()
  const rotate = useRotateJoinCode(communityId)
  const rotatingLong = useSlowPending(rotate.isPending)
  const failureMessage = useFailureMessage()

  const loadErrorMessage = useMemo(
    () => (isError ? failureMessage(error, t('list.joinCodeUnavailable')) : ''),
    [isError, error, failureMessage, t],
  )

  const expiry = data ? joinCodeExpiry(data.expiresAt, new Date()) : null
  const expired = expiry?.status === 'expired'
  const code = data?.code ?? ''
  const locale = i18n.language.startsWith('en') ? 'en-US' : 'es-ES'

  const expiryText = () => {
    if (!data || expiry?.status !== 'valid') {
      return t('list.joinCodeExpired')
    }
    const expiresAt = new Date(data.expiresAt)
    return expiresAt.toDateString() === new Date().toDateString()
      ? t('list.joinCodeExpiresToday')
      : t('list.joinCodeExpires', {
          date: new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'long' }).format(
            expiresAt,
          ),
        })
  }

  const copy = () => {
    copyToClipboard(code)
      .then(() => showSnackbar(t('list.codeCopied')))
      .catch(() => showSnackbar(t('list.shareFailed')))
  }

  const share = () => {
    shareText(t('list.shareMessage', { name: communityName, code })).catch(() =>
      showSnackbar(t('list.shareFailed')),
    )
  }

  const confirmRotation = () => {
    onConfirmingRotationChange(false)
    rotate.mutate(undefined, {
      onSuccess: () => showSnackbar(t('list.rotate.done')),
      onError: (cause) => showError(cause, t('list.rotate.failed')),
    })
  }

  return (
    <View className="gap-3 rounded-lg border border-line bg-surface p-4 dark:border-line-dark dark:bg-surface-dark">
      <View className="gap-1">
        <Text className="text-sm text-muted dark:text-muted-dark">
          {t('list.joinCodeLabel', { name: communityName })}
        </Text>

        {data ? (
          <>
            <View
              accessible
              accessibilityLabel={t('list.joinCodeAccessible', { code: code.split('').join(' ') })}
              className="flex-row flex-wrap"
            >
              {joinCodeGroups(code).map((group) => (
                <Text
                  key={group}
                  className={`text-4xl font-bold tracking-widest ${
                    expired
                      ? 'text-muted line-through dark:text-muted-dark'
                      : 'text-content dark:text-content-dark'
                  }`}
                >
                  {group}
                </Text>
              ))}
            </View>
            {online ? null : (
              <Text className="text-sm font-medium text-content dark:text-content-dark">
                {t('list.joinCodeMayHaveChanged')}
              </Text>
            )}
            <Text
              className={`text-sm ${expired ? 'font-medium text-danger dark:text-danger-dark' : 'text-muted dark:text-muted-dark'}`}
            >
              {expiryText()}
            </Text>
          </>
        ) : (
          <Text className="text-sm text-muted dark:text-muted-dark">
            {!online
              ? t('list.joinCodeOffline')
              : isError
                ? loadErrorMessage
                : t('list.joinCodeLoading')}
          </Text>
        )}
      </View>

      <View className="flex-row flex-wrap gap-3">
        <Button
          label={t('list.shareCode')}
          icon="share"
          onPress={share}
          disabled={!data || expired}
          variant={expired ? 'secondary' : 'primary'}
          size="sm"
          fullWidth={false}
          accessibilityLabel={t('list.shareCodeOf', { name: communityName })}
          accessibilityHint={t('list.shareCodeHint')}
        />
        <Button
          label={t('list.copyCode')}
          icon="copy"
          onPress={copy}
          disabled={!data || expired}
          variant="secondary"
          size="sm"
          fullWidth={false}
          accessibilityLabel={t('list.copyCodeOf', { name: communityName })}
          accessibilityHint={t('list.copyCodeHint')}
        />
      </View>
      <Button
        label={t('list.rotate.action')}
        icon="refresh"
        onPress={() => onConfirmingRotationChange(true)}
        disabled={!data}
        loading={rotate.isPending}
        loadingLabel={rotatingLong ? t('members.pin.waiting') : t('list.rotate.pending')}
        variant={expired ? 'primary' : 'text'}
        size="sm"
        accessibilityHint={t('list.rotate.actionHint')}
      />

      <Dialog
        stacked={largeText}
        visible={confirmingRotation}
        title={t('list.rotate.title')}
        onDismiss={() => onConfirmingRotationChange(false)}
        confirmLabel={t('list.rotate.confirm')}
        onConfirm={confirmRotation}
        cancelLabel={t('common.cancel')}
      >
        <Text className="text-base text-content dark:text-content-dark">
          {t('list.rotate.body')}
        </Text>
      </Dialog>
    </View>
  )
}
