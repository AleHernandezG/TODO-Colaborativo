import { Pressable, Text, View } from 'react-native'

import { minTouchTarget, tabularNums } from '@/theme'

import { Icon, type IconName } from './Icon'

type QuantityStepperProps = {
  value: number
  onChange: (value: number) => void
  min?: number
  decrementLabel: string
  incrementLabel: string
  valueLabel: string
}

export function QuantityStepper({
  value,
  onChange,
  min = 1,
  decrementLabel,
  incrementLabel,
  valueLabel,
}: QuantityStepperProps) {
  const canDecrement = value > min

  return (
    <View className="flex-row items-center gap-3">
      <StepperButton
        icon="remove"
        accessibilityLabel={decrementLabel}
        disabled={!canDecrement}
        onPress={() => onChange(value - 1)}
      />
      <Text
        accessibilityLabel={valueLabel}
        style={tabularNums}
        className="min-w-10 text-center text-lg font-semibold text-content dark:text-content-dark"
      >
        {value}
      </Text>
      <StepperButton
        icon="add"
        accessibilityLabel={incrementLabel}
        onPress={() => onChange(value + 1)}
      />
    </View>
  )
}

function StepperButton({
  icon,
  accessibilityLabel,
  onPress,
  disabled = false,
}: {
  icon: IconName
  accessibilityLabel: string
  onPress: () => void
  disabled?: boolean
}) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ disabled }}
      style={{ minWidth: minTouchTarget, minHeight: minTouchTarget }}
      className={`items-center justify-center rounded-md border border-line-strong dark:border-line-strong-dark ${
        disabled ? 'opacity-50' : 'active:opacity-70'
      }`}
    >
      <Icon name={icon} />
    </Pressable>
  )
}
