import { render } from '@testing-library/react-native'
import type { ReactNode } from 'react'

import TabsLayout from '@/app/(tabs)/_layout'

let mockHydrated = true
let mockMembership: { community: { id: string } } | null = null
const mockTabs = jest.fn()
const mockPushNotifications = jest.fn()

jest.mock('expo-router', () => ({
  Redirect: ({ href }: { href: string }) => {
    const { Text } = jest.requireActual('react-native')
    return <Text>{`redirect:${href}`}</Text>
  },
}))

jest.mock('expo-router/unstable-native-tabs', () => {
  const { Text } = jest.requireActual('react-native')
  function NativeTabs(props: { children: ReactNode }) {
    mockTabs(props)
    return props.children
  }
  function Trigger({ name, children }: { name: string; children: ReactNode }) {
    return (
      <>
        <Text>{`tab:${name}`}</Text>
        {children}
      </>
    )
  }
  function Hidden() {
    return null
  }
  NativeTabs.Trigger = Object.assign(Trigger, { Icon: Hidden, Label: Hidden })
  return { NativeTabs }
})

jest.mock('@/shared/ui/LoadingScreen', () => ({
  LoadingScreen: () => {
    const { Text } = jest.requireActual('react-native')
    return <Text>loading</Text>
  },
}))

jest.mock('@/features/notifications', () => ({
  usePushNotifications: (...args: unknown[]) => mockPushNotifications(...args),
}))

jest.mock('@/features/community', () => ({
  useActiveCommunityHydrated: () => mockHydrated,
  useActiveCommunityStore: (selector: (state: unknown) => unknown) =>
    selector({ membership: mockMembership }),
  useActiveMembershipSync: () => undefined,
  useMyCommunities: () => ({ data: [{ community: { id: 'b' } }, { community: { id: 'a' } }] }),
  useOpenCommunity: () => () => true,
}))

describe('las pestañas', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    mockHydrated = true
    mockMembership = { community: { id: 'a' } }
  })

  it('no se montan hasta que se hidrata la lista activa', async () => {
    mockHydrated = false
    const view = await render(<TabsLayout />)

    expect(view.getByText('loading')).toBeTruthy()
    expect(mockTabs).not.toHaveBeenCalled()
  })

  it('sin lista activa se va a la bienvenida', async () => {
    mockMembership = null
    const view = await render(<TabsLayout />)

    expect(view.getByText('redirect:/')).toBeTruthy()
    expect(mockTabs).not.toHaveBeenCalled()
  })

  it('son Lista y Gastos, y atrás vuelve a la primera', async () => {
    const view = await render(<TabsLayout />)

    expect(view.getAllByText(/^tab:/).map((node) => node.props.children)).toEqual([
      'tab:list',
      'tab:expenses',
    ])
    expect(mockTabs).toHaveBeenCalledWith(expect.objectContaining({ backBehavior: 'initialRoute' }))
  })

  it('registra las notificaciones de todas mis listas una vez, no por pestaña', async () => {
    await render(<TabsLayout />)

    expect(mockPushNotifications).toHaveBeenCalledTimes(1)
    expect(mockPushNotifications).toHaveBeenCalledWith(['a', 'b'], expect.any(Function))
  })
})
