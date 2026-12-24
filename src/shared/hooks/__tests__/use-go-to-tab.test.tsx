import { act } from '@testing-library/react-native'
import { router, Stack, Tabs, usePathname } from 'expo-router'
import { renderRouter } from 'expo-router/testing-library'
import { useEffect } from 'react'
import { Text } from 'react-native'

import { type Tab, useGoToTab } from '../use-go-to-tab'

const current = { goToTab: (_tab: Tab) => {}, pathname: '' }

function Root() {
  const goToTab = useGoToTab()
  const pathname = usePathname()

  useEffect(() => {
    Object.assign(current, { goToTab, pathname })
  }, [goToTab, pathname])

  return <Stack />
}

const routes = {
  _layout: Root,
  index: () => <Text>bienvenida</Text>,
  create: () => <Text>crear</Text>,
  'shopping-mode': () => <Text>compra</Text>,
  '(tabs)/_layout': () => <Tabs backBehavior="initialRoute" />,
  '(tabs)/list': () => <Text>lista</Text>,
  '(tabs)/expenses': () => <Text>gastos</Text>,
}

const go = (move: () => void) => act(async () => move())

describe('useGoToTab', () => {
  it('atrás desde Gastos vuelve a Lista, y desde Lista ya no hay más', async () => {
    await renderRouter(routes, { initialUrl: '/list' })

    await go(() => current.goToTab('/expenses'))
    expect(current.pathname).toBe('/expenses')

    await go(() => router.back())
    expect(current.pathname).toBe('/list')
    expect(router.canGoBack()).toBe(false)
  })

  it('cierra lo que haya encima de las pestañas', async () => {
    await renderRouter(routes, { initialUrl: '/list' })
    await go(() => router.push('/shopping-mode'))

    await go(() => current.goToTab('/expenses'))
    expect(current.pathname).toBe('/expenses')

    await go(() => router.back())
    expect(current.pathname).toBe('/list')
  })

  it('al crear una lista quita la bienvenida de la pila', async () => {
    await renderRouter(routes, { initialUrl: '/' })
    await go(() => router.push('/create'))

    await go(() => current.goToTab('/list'))
    expect(current.pathname).toBe('/list')
    expect(router.canGoBack()).toBe(false)
  })
})
