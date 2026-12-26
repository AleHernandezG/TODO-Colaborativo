import { useTranslation } from 'react-i18next'
import { Text, View } from 'react-native'

import { useUpdateOffer } from '../hooks/use-update-offer'
import { Button } from './Button'
import { Icon } from './Icon'

export function UpdateStrip() {
  const { visible } = useUpdateOffer()

  return (
    <View collapsable={false} accessibilityLiveRegion="polite">
      {visible ? <UpdateOffer /> : null}
    </View>
  )
}

function UpdateOffer() {
  const { t } = useTranslation()
  const { restarting, problem, restart, dismiss } = useUpdateOffer()

  return (
    <View className="gap-1 border-b border-line bg-surface px-4 py-2 dark:border-line-dark dark:bg-surface-dark">
      <View className="flex-row items-center gap-3">
        <Icon name="refresh" color="textMuted" />
        <View className="flex-1 gap-1">
          <Text className="text-sm text-content dark:text-content-dark">{t('update.ready')}</Text>
          {problem ? (
            <Text className="text-sm text-muted dark:text-muted-dark">
              {t(`update.${problem}`)}
            </Text>
          ) : null}
        </View>
      </View>
      <View className="flex-row flex-wrap justify-end gap-3">
        <Button
          label={t('update.later')}
          onPress={dismiss}
          disabled={restarting}
          variant="text"
          size="sm"
          fullWidth={false}
        />
        <Button
          label={t('update.restart')}
          onPress={() => void restart()}
          loading={restarting}
          loadingLabel={t('update.restarting')}
          accessibilityHint={t('update.restartHint')}
          variant="secondary"
          size="sm"
          fullWidth={false}
        />
      </View>
    </View>
  )
}
