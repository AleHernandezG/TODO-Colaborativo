import { fireEvent, render } from '@testing-library/react-native'

import i18n from '@/shared/lib/i18n'

import { inferItemCategory } from '../../../domain/item-category'
import { AddItemBar } from '../AddItemBar'

describe('AddItemBar', () => {
  beforeEach(async () => {
    await i18n.changeLanguage('es')
  })

  it('añade lo que se escribe tal cual, sin enlazarlo al catálogo', async () => {
    const onAdd = jest.fn()
    const view = await render(<AddItemBar onAdd={onAdd} />)
    const buttonsBefore = view.getAllByRole('button').length

    await fireEvent.changeText(view.getByTestId('add-item-name'), 'agua')
    expect(view.getAllByRole('button')).toHaveLength(buttonsBefore)

    await fireEvent.press(view.getByRole('button', { name: i18n.t('items.add.submit') }))

    expect(onAdd).toHaveBeenCalledWith({
      name: 'agua',
      quantity: 1,
      catalogProductId: null,
      imageUri: null,
      category: inferItemCategory('agua'),
    })
    expect(view.getByTestId('add-item-name').props.value).toBe('')
  })

  it('no añade un nombre en blanco', async () => {
    const onAdd = jest.fn()
    const view = await render(<AddItemBar onAdd={onAdd} />)

    await fireEvent.changeText(view.getByTestId('add-item-name'), '   ')
    await fireEvent(view.getByTestId('add-item-name'), 'submitEditing')

    expect(onAdd).not.toHaveBeenCalled()
  })
})
