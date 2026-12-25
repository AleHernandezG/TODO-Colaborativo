import type { Ref } from 'react'
import { Text, TextInput, View } from 'react-native'

import { minTouchTarget, usePalette } from '@/theme'

type InputProps = {
  ref?: Ref<TextInput>
  label: string
  labelHidden?: boolean
  value: string
  onChangeText: (value: string) => void
  placeholder?: string
  error?: string | null
  help?: string
  autoCapitalize?: 'none' | 'sentences' | 'words' | 'characters'
  autoCorrect?: boolean
  maxLength?: number
  autoFocus?: boolean
  returnKeyType?: 'next' | 'done'
  onSubmitEditing?: () => void
  testID?: string
  secureTextEntry?: boolean
  keyboardType?: 'default' | 'numeric' | 'email-address' | 'number-pad' | 'decimal-pad'
  size?: 'md' | 'lg'
  suffix?: string
}

const textSize = {
  md: 'text-lg',
  lg: 'text-3xl',
}

export function Input({
  ref,
  label,
  labelHidden = false,
  value,
  onChangeText,
  placeholder,
  error = null,
  help,
  autoCapitalize = 'sentences',
  autoCorrect = true,
  maxLength,
  autoFocus = false,
  returnKeyType = 'done',
  onSubmitEditing,
  testID,
  secureTextEntry = false,
  keyboardType = 'default',
  size = 'md',
  suffix,
}: InputProps) {
  const palette = usePalette()

  return (
    <View className="gap-2">
      {labelHidden ? null : (
        <Text className="text-base font-medium text-content dark:text-content-dark">{label}</Text>
      )}

      <View
        className={`flex-row items-center rounded-md border bg-surface dark:bg-surface-dark ${
          error
            ? 'border-danger dark:border-danger-dark'
            : 'border-line-strong dark:border-line-strong-dark'
        }`}
      >
        <View className="flex-1">
          <TextInput
            ref={ref}
            testID={testID}
            value={value}
            onChangeText={onChangeText}
            autoCapitalize={autoCapitalize}
            autoCorrect={autoCorrect}
            maxLength={maxLength}
            autoFocus={autoFocus}
            returnKeyType={returnKeyType}
            onSubmitEditing={onSubmitEditing}
            secureTextEntry={secureTextEntry}
            keyboardType={keyboardType}
            accessibilityLabel={label}
            accessibilityHint={error ?? help}
            style={{ minHeight: minTouchTarget, color: palette.text }}
            className={`px-4 py-3 ${textSize[size]}`}
          />
          {placeholder && value === '' ? (
            <View
              pointerEvents="none"
              accessibilityElementsHidden
              importantForAccessibility="no-hide-descendants"
              className="absolute inset-0 justify-center px-4"
            >
              <Text
                numberOfLines={1}
                className={`text-muted dark:text-muted-dark ${textSize[size]}`}
              >
                {placeholder}
              </Text>
            </View>
          ) : null}
        </View>
        {suffix ? (
          <Text
            accessibilityElementsHidden
            importantForAccessibility="no"
            className={`pr-4 text-muted dark:text-muted-dark ${textSize[size]}`}
          >
            {suffix}
          </Text>
        ) : null}
      </View>

      {error ? (
        <Text
          accessibilityLiveRegion="polite"
          className="text-sm text-danger dark:text-danger-dark"
        >
          {error}
        </Text>
      ) : help ? (
        <Text className="text-sm text-muted dark:text-muted-dark">{help}</Text>
      ) : null}
    </View>
  )
}
