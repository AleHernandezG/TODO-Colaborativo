import { fireEvent, render } from '@testing-library/react-native'
import type { ComponentProps } from 'react'
import { Text } from 'react-native'

import { ServerError } from '@/shared/lib/errors'
import i18n from '@/shared/lib/i18n'

import { ItemsUnavailable } from '../ItemsUnavailable'

const onRetry = jest.fn()

const base: Omit<ComponentProps<typeof ItemsUnavailable>, 'children'> = {
  hasData: false,
  isLoading: false,
  isFetching: false,
  isPaused: false,
  isError: false,
  error: null,
  onRetry,
}

function unavailable(overrides: Partial<typeof base>) {
  return render(
    <ItemsUnavailable {...base} {...overrides}>
      <Text>Lista vacía</Text>
    </ItemsUnavailable>,
  )
}

describe('ItemsUnavailable', () => {
  beforeEach(async () => {
    jest.clearAllMocks()
    jest.spyOn(console, 'error').mockImplementation(() => undefined)
    jest.spyOn(console, 'warn').mockImplementation(() => undefined)
    await i18n.changeLanguage('es')
  })

  it('sin red y sin copia dice que no hay lista guardada', async () => {
    const view = await unavailable({ isPaused: true })

    expect(view.getByText(i18n.t('list.offline.noList'))).toBeTruthy()
    expect(view.queryByText('Lista vacía')).toBeNull()
  })

  it('sin red y con la lista vacía guardada enseña la lista vacía', async () => {
    const view = await unavailable({ isPaused: true, hasData: true })

    expect(view.getByText('Lista vacía')).toBeTruthy()
    expect(view.queryByText(i18n.t('list.offline.noList'))).toBeNull()
  })

  it('un error enseña su código y deja reintentar', async () => {
    const view = await unavailable({
      isError: true,
      error: new ServerError('items.list', 'permission denied', '42501'),
    })
    expect(view.getByText(/\(42501\)/)).toBeTruthy()
    expect(view.queryByText('Lista vacía')).toBeNull()

    await fireEvent.press(view.getByRole('button', { name: i18n.t('common.retry') }))
    expect(onRetry).toHaveBeenCalledTimes(1)
  })

  it('mientras reintenta, el botón está en carga', async () => {
    const view = await unavailable({ isError: true, isFetching: true, hasData: true })
    await fireEvent.press(view.getByRole('button', { name: i18n.t('common.retry') }))

    expect(onRetry).not.toHaveBeenCalled()
  })
})
