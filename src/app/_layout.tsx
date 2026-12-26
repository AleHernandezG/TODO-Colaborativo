import '../global.css'
import '../shared/lib/i18n'

import { PersistQueryClientProvider } from '@tanstack/react-query-persist-client'
import { Stack } from 'expo-router'
import { StatusBar } from 'expo-status-bar'
import { useColorScheme } from 'react-native'
import { PaperProvider, Portal } from 'react-native-paper'
import { SafeAreaProvider } from 'react-native-safe-area-context'

import { MembersRealtime } from '@/features/community'
import { hasExpenseDeletesAwaitingUndo, registerExpenseMutationDefaults } from '@/features/expenses'
import { hasItemDeletesAwaitingUndo, registerItemMutationDefaults } from '@/features/items'
import { SessionGate } from '@/features/session'
import { useUpdateCheck } from '@/shared/hooks/use-update-check'
import { resumeOnlyWhen } from '@/shared/lib/mutation-queue'
import { initObservability, wrapRootLayout } from '@/shared/lib/observability'
import { queryClient } from '@/shared/lib/query-client'
import { persistOptions } from '@/shared/lib/query-persister'
import { registerDeferredWork, reportEmergencyLaunch } from '@/shared/lib/updates'
import { SnackbarHost } from '@/shared/ui/SnackbarHost'
import { paperDarkTheme, paperLightTheme } from '@/theme'

initObservability()
reportEmergencyLaunch()

registerExpenseMutationDefaults(queryClient)
registerItemMutationDefaults(queryClient)
resumeOnlyWhen((key) => queryClient.getMutationDefaults(key).mutationFn !== undefined)
registerDeferredWork(() => hasItemDeletesAwaitingUndo(queryClient))
registerDeferredWork(() => hasExpenseDeletesAwaitingUndo(queryClient))

function RootLayout() {
  useUpdateCheck()
  const scheme = useColorScheme()
  const theme = scheme === 'dark' ? paperDarkTheme : paperLightTheme

  return (
    <PersistQueryClientProvider
      client={queryClient}
      persistOptions={persistOptions}
      onSuccess={() => queryClient.resumePausedMutations()}
    >
      <SafeAreaProvider>
        <PaperProvider theme={theme}>
          <Portal.Host>
            <StatusBar style="auto" />
            <SessionGate>
              <Stack screenOptions={{ headerShown: false }} />
              <MembersRealtime />
              <SnackbarHost />
            </SessionGate>
          </Portal.Host>
        </PaperProvider>
      </SafeAreaProvider>
    </PersistQueryClientProvider>
  )
}

export default wrapRootLayout(RootLayout)
