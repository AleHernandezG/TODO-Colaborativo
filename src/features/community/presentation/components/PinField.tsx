import type { Ref } from 'react'
import type { TextInput } from 'react-native'

import { Input } from '@/shared/ui/Input'

import { pinLength } from '../../domain/pin'

type PinFieldProps = {
  ref?: Ref<TextInput>
  label: string
  value: string
  onChangeText: (value: string) => void
  showDigits: boolean
  error?: string | null
  help?: string
  placeholder?: string
  autoFocus?: boolean
  onSubmitEditing?: () => void
  testID: string
}

export function PinField({
  ref,
  label,
  value,
  onChangeText,
  showDigits,
  error,
  help,
  placeholder,
  autoFocus = false,
  onSubmitEditing,
  testID,
}: PinFieldProps) {
  return (
    <Input
      ref={ref}
      testID={testID}
      label={label}
      value={value}
      onChangeText={(next) => onChangeText(next.replace(/\D/g, ''))}
      error={error}
      help={help}
      placeholder={placeholder}
      maxLength={pinLength}
      keyboardType="number-pad"
      secureTextEntry={!showDigits}
      autoCapitalize="none"
      autoCorrect={false}
      autoFocus={autoFocus}
      returnKeyType={onSubmitEditing ? 'done' : 'next'}
      onSubmitEditing={onSubmitEditing}
    />
  )
}
