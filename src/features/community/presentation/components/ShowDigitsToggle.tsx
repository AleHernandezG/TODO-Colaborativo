import { useTranslation } from 'react-i18next'
import { Pressable, Text } from 'react-native'

import { CheckboxMark } from '@/shared/ui/Checkbox'
import { minTouchTarget } from '@/theme'

type ShowDigitsToggleProps = {
  shown: boolean
  onToggle: () => void
}

export function ShowDigitsToggle({ shown, onToggle }: ShowDigitsToggleProps) {
  const { t } = useTranslation()

  return (
    <Pressable
      onPress={onToggle}
      accessibilityRole="checkbox"
      accessibilityLabel={t('members.pin.showDigits')}
      accessibilityState={{ checked: shown }}
      style={{ minHeight: minTouchTarget }}
      className="flex-row items-center gap-3 active:opacity-70"
    >
      <CheckboxMark checked={shown} />
      <Text className="flex-1 text-base text-content dark:text-content-dark">
        {t('members.pin.showDigits')}
      </Text>
    </Pressable>
  )
}
