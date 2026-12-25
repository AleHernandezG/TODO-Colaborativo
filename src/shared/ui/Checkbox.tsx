import { Pressable, View } from 'react-native'

import { minTouchTarget } from '@/theme'

import { Icon } from './Icon'

type CheckboxProps = {
  checked: boolean
  onToggle: () => void
  accessibilityLabel: string
  testID?: string
}

export function Checkbox({ checked, onToggle, accessibilityLabel, testID }: CheckboxProps) {
  return (
    <Pressable
      testID={testID}
      onPress={onToggle}
      accessibilityRole="checkbox"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ checked }}
      hitSlop={{ left: 8, right: 8 }}
      style={{ minWidth: minTouchTarget, minHeight: minTouchTarget }}
      className="items-center justify-center active:opacity-70"
    >
      <CheckboxMark checked={checked} />
    </Pressable>
  )
}

export function CheckboxMark({ checked }: { checked: boolean }) {
  return (
    <View
      className={`h-7 w-7 items-center justify-center rounded-md ${
        checked
          ? 'bg-primary dark:bg-primary-dark'
          : 'border-2 border-line-strong dark:border-line-strong-dark'
      }`}
    >
      {checked ? <Icon name="check" color="onPrimary" /> : null}
    </View>
  )
}
