import { Text } from 'react-native'

export function DialogProblem({ message }: { message: string | null }) {
  return message ? (
    <Text accessibilityLiveRegion="polite" className="text-base text-danger dark:text-danger-dark">
      {message}
    </Text>
  ) : null
}
