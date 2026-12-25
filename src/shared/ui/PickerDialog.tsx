import type { ReactNode } from 'react'
import { ScrollView } from 'react-native'
import { Dialog as PaperDialog, Portal } from 'react-native-paper'

import { radius, usePalette } from '@/theme'

import { useDialogMaxHeight } from '../hooks/use-dialog-max-height'
import { Button } from './Button'

type PickerDialogProps = {
  visible: boolean
  title: string
  onDismiss: () => void
  closeLabel: string
  closeDisabled?: boolean
  children: ReactNode
}

export function PickerDialog({
  visible,
  title,
  onDismiss,
  closeLabel,
  closeDisabled = false,
  children,
}: PickerDialogProps) {
  const palette = usePalette()
  const maxHeight = useDialogMaxHeight()

  return (
    <Portal>
      <PaperDialog
        visible={visible}
        onDismiss={onDismiss}
        dismissable={!closeDisabled}
        style={{ backgroundColor: palette.surface, borderRadius: radius.lg, maxHeight }}
      >
        <PaperDialog.Title style={{ color: palette.text }}>{title}</PaperDialog.Title>

        <PaperDialog.ScrollArea
          style={{ paddingHorizontal: 0, marginBottom: 0, borderColor: palette.border }}
        >
          <ScrollView
            contentContainerStyle={{ paddingHorizontal: 20, paddingVertical: 12 }}
            keyboardShouldPersistTaps="handled"
          >
            {children}
          </ScrollView>
        </PaperDialog.ScrollArea>

        <PaperDialog.Actions style={{ paddingHorizontal: 20, paddingVertical: 16 }}>
          <Button
            label={closeLabel}
            onPress={onDismiss}
            disabled={closeDisabled}
            variant="text"
            size="sm"
          />
        </PaperDialog.Actions>
      </PaperDialog>
    </Portal>
  )
}
