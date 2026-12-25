import { render, screen } from '@testing-library/react-native'
import { Text } from 'react-native'
import { PaperProvider } from 'react-native-paper'

import { Dialog } from '../Dialog'

let mockLargeText = false

jest.mock('../../hooks/use-large-text', () => ({ useLargeText: () => mockLargeText }))
jest.mock('../Button', () => ({
  Button: ({ label, variant }: { label: string; variant: string }) => {
    const { Text: MockText } = jest.requireActual('react-native')
    return <MockText>{`${label}:${variant}`}</MockText>
  },
}))

const renderDialog = (stacked?: boolean) =>
  render(
    <PaperProvider>
      <Dialog
        visible
        title="Título"
        onDismiss={jest.fn()}
        confirmLabel="Guardar"
        onConfirm={jest.fn()}
        cancelLabel="Cancelar"
        stacked={stacked}
      >
        <Text>Cuerpo</Text>
      </Dialog>
    </PaperProvider>,
  )

describe('Dialog', () => {
  it.each([
    ['con letra normal van en fila', false, undefined, 'secondary'],
    ['con letra grande se apilan sin pedirlo', true, undefined, 'text'],
    ['con letra grande se apilan aunque digan que no', true, false, 'text'],
    ['con letra normal se apilan si se pide', false, true, 'text'],
  ])('%s', async (_case, largeText, stacked, variant) => {
    mockLargeText = largeText
    await renderDialog(stacked)

    expect(screen.getByText(`Cancelar:${variant}`)).toBeTruthy()
  })
})
