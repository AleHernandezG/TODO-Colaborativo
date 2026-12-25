import { Snackbar } from 'react-native-paper'

import { useSnackbarStore } from '../hooks/use-snackbar'

const shortestMs = 5000
const longestMs = 15000
const readingMsPerCharacter = 60

function readingTime(message: string) {
  return Math.min(longestMs, Math.max(shortestMs, message.length * readingMsPerCharacter))
}

export function SnackbarHost() {
  const message = useSnackbarStore((state) => state.message)
  const action = useSnackbarStore((state) => state.action)
  const dismiss = useSnackbarStore((state) => state.dismiss)

  return (
    <Snackbar
      visible={message !== null}
      onDismiss={dismiss}
      duration={action || message === null ? shortestMs : readingTime(message)}
      action={
        action
          ? {
              label: action.label,
              onPress: () => {
                action.onPress()
                dismiss()
              },
            }
          : undefined
      }
    >
      {message ?? ''}
    </Snackbar>
  )
}
