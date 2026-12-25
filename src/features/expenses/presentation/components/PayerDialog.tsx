import { useTranslation } from 'react-i18next'
import { Pressable, Text, View } from 'react-native'

import type { CommunityMember } from '@/features/community'
import { PickerDialog } from '@/shared/ui/PickerDialog'
import { rowMinHeight } from '@/theme'

import { useMemberNames } from '../hooks/use-member-name'

type PayerDialogProps = {
  members: CommunityMember[]
  payerId: string
  onSelect: (memberId: string) => void
  onDismiss: () => void
}

export function PayerDialog({ members, payerId, onSelect, onDismiss }: PayerDialogProps) {
  const { t } = useTranslation()
  const { labelOf, noteOf } = useMemberNames(members)

  return (
    <PickerDialog
      visible
      title={t('expenses.payerTitle')}
      onDismiss={onDismiss}
      closeLabel={t('common.close')}
    >
      <View accessibilityRole="radiogroup">
        {members.map(({ id }) => {
          const checked = id === payerId
          const note = noteOf(id)
          return (
            <Pressable
              key={id}
              onPress={() => {
                onSelect(id)
                onDismiss()
              }}
              accessibilityRole="radio"
              accessibilityState={{ checked }}
              accessibilityLabel={[labelOf(id), note].filter(Boolean).join(', ')}
              style={{ minHeight: rowMinHeight.default }}
              className="flex-row items-center gap-3 border-b border-line py-1 active:opacity-70 dark:border-line-dark"
            >
              <View
                className={`h-7 w-7 items-center justify-center rounded-full border-2 ${
                  checked
                    ? 'border-primary dark:border-primary-dark'
                    : 'border-line-strong dark:border-line-strong-dark'
                }`}
              >
                {checked ? (
                  <View className="h-3.5 w-3.5 rounded-full bg-primary dark:bg-primary-dark" />
                ) : null}
              </View>
              <View className="flex-1">
                <Text className="text-lg text-content dark:text-content-dark">{labelOf(id)}</Text>
                {note ? (
                  <Text className="text-sm text-muted dark:text-muted-dark">{note}</Text>
                ) : null}
              </View>
            </Pressable>
          )
        })}
      </View>
    </PickerDialog>
  )
}
