import { fireEvent, render } from '@testing-library/react-native'
import type { ReactNode } from 'react'

import { SettleDebtDialog } from '../SettleDebtDialog'

const mockSettle = jest.fn()
const mockShow = jest.fn()

jest.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}))
jest.mock('@/shared/hooks/use-snackbar', () => ({ useSnackbar: () => mockShow }))
jest.mock('@/shared/hooks/use-sync-status', () => ({ useSyncStatus: () => ({ online: true }) }))
jest.mock('../../hooks/use-create-settlement', () => ({
  useCreateSettlement: () => ({ mutate: mockSettle }),
}))
jest.mock('@/shared/ui/Dialog', () => ({
  Dialog: ({
    confirmLabel,
    onConfirm,
  }: {
    confirmLabel: string
    onConfirm: () => void
  }): ReactNode => {
    const { Text } = jest.requireActual('react-native')
    return <Text onPress={onConfirm}>{confirmLabel}</Text>
  },
}))

const transfer = {
  fromMemberId: 'a',
  fromUsername: 'Ana',
  toMemberId: 'b',
  toUsername: 'Bea',
  amountCents: 1000,
}

async function confirm(stillOwed: boolean) {
  const view = await render(
    <SettleDebtDialog
      communityId="home"
      transfer={transfer}
      selfId="a"
      stillOwed={stillOwed}
      onDismiss={jest.fn()}
    />,
  )
  await fireEvent.press(view.getByText('expenses.confirmSettle'))
}

describe('SettleDebtDialog', () => {
  beforeEach(() => jest.clearAllMocks())

  it('apunta el pago por el importe que enseña', async () => {
    await confirm(true)
    expect(mockSettle).toHaveBeenCalledWith({
      fromMemberId: 'a',
      toMemberId: 'b',
      amountCents: 1000,
    })
  })

  it('si otro la saldó con el diálogo abierto, no apunta un segundo pago', async () => {
    await confirm(false)
    expect(mockSettle).not.toHaveBeenCalled()
    expect(mockShow).toHaveBeenCalledWith('expenses.debtChanged')
  })
})
