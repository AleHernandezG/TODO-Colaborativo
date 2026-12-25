import type { ReactNode } from 'react'
import { ScrollView, View } from 'react-native'
import { Dialog as PaperDialog, Portal } from 'react-native-paper'

import { radius, usePalette } from '@/theme'

import { useDialogMaxHeight } from '../hooks/use-dialog-max-height'
import { useLargeText } from '../hooks/use-large-text'
import { Button } from './Button'

type DialogProps = {
  visible: boolean
  title: string
  onDismiss: () => void
  onCancel?: () => void
  dismissable?: boolean
  confirmLabel: string
  onConfirm: () => void
  confirmVariant?: 'primary' | 'danger'
  confirmDisabled?: boolean
  confirmLoading?: boolean
  confirmLoadingLabel?: string
  cancelLabel: string
  cancelDisabled?: boolean
  stacked?: boolean
  children: ReactNode
}

export function Dialog({
  visible,
  title,
  onDismiss,
  onCancel = onDismiss,
  dismissable = true,
  confirmLabel,
  onConfirm,
  confirmVariant = 'primary',
  confirmDisabled = false,
  confirmLoading = false,
  confirmLoadingLabel,
  cancelLabel,
  cancelDisabled = false,
  stacked: stackedAlways = false,
  children,
}: DialogProps) {
  const palette = usePalette()
  const maxHeight = useDialogMaxHeight()
  const largeText = useLargeText()
  const stacked = stackedAlways || largeText

  return (
    <Portal>
      <PaperDialog
        visible={visible}
        onDismiss={onDismiss}
        dismissable={dismissable}
        style={{ backgroundColor: palette.surface, borderRadius: radius.lg, maxHeight }}
      >
        <PaperDialog.Title style={{ color: palette.text }}>{title}</PaperDialog.Title>

        <PaperDialog.ScrollArea
          style={{ paddingHorizontal: 0, marginBottom: 0, borderColor: palette.border }}
        >
          <ScrollView
            contentContainerStyle={{ paddingHorizontal: 20, paddingVertical: 8 }}
            keyboardShouldPersistTaps="handled"
          >
            {children}
          </ScrollView>
        </PaperDialog.ScrollArea>

        <PaperDialog.Actions style={{ paddingHorizontal: 20, paddingVertical: 16 }}>
          <View className={`w-full gap-3 ${stacked ? 'flex-col-reverse' : 'flex-row'}`}>
            <View className={stacked ? '' : 'flex-1'}>
              <Button
                label={cancelLabel}
                onPress={onCancel}
                disabled={cancelDisabled}
                variant={stacked ? 'text' : 'secondary'}
                size="sm"
              />
            </View>
            <View className={stacked ? '' : 'flex-1'}>
              <Button
                label={confirmLabel}
                onPress={onConfirm}
                variant={confirmVariant}
                disabled={confirmDisabled}
                loading={confirmLoading}
                loadingLabel={confirmLoadingLabel}
                size="sm"
              />
            </View>
          </View>
        </PaperDialog.Actions>
      </PaperDialog>
    </Portal>
  )
}
