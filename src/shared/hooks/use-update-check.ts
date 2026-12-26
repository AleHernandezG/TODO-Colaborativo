import { useCallback } from 'react'

import { checkForUpdate } from '../lib/updates'
import { useAppForeground } from './use-app-foreground'

export function useUpdateCheck() {
  useAppForeground(useCallback(() => void checkForUpdate(), []))
}
