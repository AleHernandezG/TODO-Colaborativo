import { fireEvent, render } from '@testing-library/react-native'

import i18n from '@/shared/lib/i18n'

import type { Item } from '../../../domain/item'
import { ItemRow } from '../ItemRow'

jest.mock('../ItemImage', () => {
  const { Text } = jest.requireActual('react-native')
  return { ItemImage: () => <Text>foto</Text> }
})

const milk: Item = {
  id: '1',
  name: 'Leche entera',
  quantity: 2,
  isPurchased: false,
  imagePath: null,
  catalogProductId: null,
  category: 'dairy_eggs',
  createdAt: '2026-09-07T10:00:00Z',
}

const onToggle = jest.fn()
const onEdit = jest.fn()
const onDelete = jest.fn()

function row({ item = milk, queued = false, catalogImageUrl = null as string | null } = {}) {
  return (
    <ItemRow
      item={item}
      queued={queued}
      uploadingImage={false}
      catalogImageUrl={catalogImageUrl}
      onToggle={onToggle}
      onEdit={onEdit}
      onDelete={onDelete}
    />
  )
}

describe('ItemRow', () => {
  beforeEach(async () => {
    jest.clearAllMocks()
    await i18n.changeLanguage('es')
  })

  it('tocar la fila abre el artículo y no lo marca', async () => {
    const view = await render(row())
    await fireEvent.press(view.getByLabelText('Leche entera, cantidad 2, pendiente'))

    expect(onEdit).toHaveBeenCalledTimes(1)
    expect(onToggle).not.toHaveBeenCalled()
  })

  it.each([
    ['activate', onToggle],
    ['edit', onEdit],
    ['delete', onDelete],
  ])('la acción %s de TalkBack llega a su destino', async (actionName, expected) => {
    const view = await render(row())
    await fireEvent(
      view.getByLabelText('Leche entera, cantidad 2, pendiente'),
      'accessibilityAction',
      { nativeEvent: { actionName } },
    )

    const called = [onToggle, onEdit, onDelete].filter((action) => action.mock.calls.length > 0)
    expect(called).toEqual([expected])
  })

  it('la marca de la cola aparece y se va', async () => {
    const view = await render(row({ queued: true }))
    expect(
      view.getByLabelText(
        'Leche entera, cantidad 2, pendiente. Se enviará al recuperar la conexión',
      ),
    ).toBeTruthy()

    await view.rerender(row())
    expect(view.queryByText('Se enviará al recuperar la conexión')).toBeNull()
  })

  it('solo reserva sitio para la foto si la hay', async () => {
    const view = await render(row())
    expect(view.queryByText('foto', { includeHiddenElements: true })).toBeNull()

    await view.rerender(row({ catalogImageUrl: 'https://example.com/leche.jpg' }))
    expect(view.getByText('foto', { includeHiddenElements: true })).toBeTruthy()
  })
})
