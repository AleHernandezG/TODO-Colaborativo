import { useTranslation } from 'react-i18next'
import { Text, View } from 'react-native'

import { Icon, type IconName } from './Icon'

export type ConnectionStatus = 'ok' | 'offline' | 'checking' | 'unreachable' | 'channelDown'

type StatusStripProps = {
  status: ConnectionStatus
  code: string | null
  offlineLabel?: string
}

const icons: Record<Exclude<ConnectionStatus, 'ok'>, IconName> = {
  offline: 'cloudOff',
  checking: 'sync',
  unreachable: 'error',
  channelDown: 'sync',
}

export function StatusStrip({ status, code, offlineLabel }: StatusStripProps) {
  return (
    <View collapsable={false} accessibilityLiveRegion="polite">
      {status === 'ok' ? null : (
        <StripMessage status={status} code={code} offlineLabel={offlineLabel} />
      )}
    </View>
  )
}

function StripMessage({
  status,
  code,
  offlineLabel,
}: {
  status: Exclude<ConnectionStatus, 'ok'>
  code: string | null
  offlineLabel?: string
}) {
  const { t } = useTranslation()
  const message = status === 'offline' && offlineLabel ? offlineLabel : t(`connection.${status}`)
  const text = code ? t('errors.withCode', { message, code }) : message

  return (
    <View
      accessible
      accessibilityLabel={text}
      className="flex-row items-center gap-3 border-b border-line bg-surface px-4 py-2 dark:border-line-dark dark:bg-surface-dark"
    >
      <Icon name={icons[status]} color="textMuted" />
      <Text className="flex-1 text-sm text-content dark:text-content-dark">{text}</Text>
    </View>
  )
}
