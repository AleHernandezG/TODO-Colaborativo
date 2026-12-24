import { useNavigationContainerRef, useRouter } from 'expo-router'
import { useCallback } from 'react'

export type Tab = '/list' | '/expenses'

const tabsRoute = '(tabs)'

type RouteState = { routes: { name: string; state?: unknown }[] }

function tabsAreFirst(state: RouteState | undefined): boolean {
  const first = state?.routes[0]
  if (!first) {
    return false
  }
  return first.name === '__root'
    ? tabsAreFirst(first.state as RouteState)
    : first.name === tabsRoute
}

export function useGoToTab() {
  const router = useRouter()
  const navigation = useNavigationContainerRef()

  return useCallback(
    (tab: Tab) => {
      const tabsMounted = tabsAreFirst(navigation.getRootState())
      if (router.canDismiss()) {
        router.dismissAll()
      }
      if (tabsMounted) {
        router.navigate(tab)
      } else {
        router.replace(tab)
      }
    },
    [router, navigation],
  )
}
