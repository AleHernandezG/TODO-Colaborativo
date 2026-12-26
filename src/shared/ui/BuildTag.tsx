import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Pressable, Text } from 'react-native'

import { minTouchTarget } from '@/theme'

import { buildInfo } from '../lib/build-info'

export function BuildTag() {
  const { t } = useTranslation()
  const [showDetail, setShowDetail] = useState(false)
  const { version, updateId, origin, channel, runtimeVersion } = buildInfo()

  const toggleDetail = () => setShowDetail((shown) => !shown)
  const detail = t('build.detail', {
    channel: channel ?? t('build.noChannel'),
    runtime: runtimeVersion ?? '?',
  })
  const spoken = t(`build.accessible.${origin}`, {
    version,
    updateId: updateId?.split('').join(' '),
  })

  return (
    <Pressable
      onLongPress={toggleDetail}
      accessibilityLabel={showDetail ? `${spoken}. ${detail}` : spoken}
      accessibilityRole="text"
      accessibilityActions={[{ name: 'longpress', label: t('build.toggleDetail') }]}
      onAccessibilityAction={toggleDetail}
      style={{ minHeight: minTouchTarget }}
      className="items-center justify-center"
    >
      <Text className="text-center text-xs text-muted dark:text-muted-dark">
        {t(`build.${origin}`, { version, updateId })}
      </Text>
      {showDetail ? (
        <Text className="text-center text-xs text-muted dark:text-muted-dark">{detail}</Text>
      ) : null}
    </Pressable>
  )
}
