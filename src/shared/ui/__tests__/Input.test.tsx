import { render, screen } from '@testing-library/react-native'

import { Input } from '../Input'

const example = { includeHiddenElements: true }

const renderInput = (value: string) =>
  render(
    <Input
      testID="code"
      label="Código de la lista"
      placeholder="K7M-Q4RT"
      value={value}
      onChangeText={jest.fn()}
    />,
  )

describe('Input', () => {
  it('vacío enseña el ejemplo sin que TalkBack lo lea en vez del nombre', async () => {
    await renderInput('')

    expect(screen.getByText('K7M-Q4RT', example)).toBeTruthy()
    expect(screen.queryByText('K7M-Q4RT', { includeHiddenElements: false })).toBeNull()
    expect(screen.getByTestId('code').props.placeholder).toBeUndefined()
    expect(screen.getByTestId('code').props.accessibilityLabel).toBe('Código de la lista')
  })

  it('con texto quita el ejemplo', async () => {
    await renderInput('PAN')

    expect(screen.queryByText('K7M-Q4RT', example)).toBeNull()
  })
})
