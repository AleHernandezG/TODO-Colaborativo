import { render } from '@testing-library/react-native'

import { BalanceSummaryCard } from '../BalanceSummaryCard'

jest.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}))

const settled = 'expenses.balanceLabel: expenses.settledUp'

describe('BalanceSummaryCard', () => {
  it('avisa de que el saldo cuenta con cambios sin enviar', async () => {
    const view = await render(<BalanceSummaryCard balanceCents={0} hasQueuedChanges />)
    expect(view.getByLabelText(`${settled}. expenses.balanceQueued`)).toBeTruthy()
  })

  it('sin cambios en la cola solo dice el saldo', async () => {
    const view = await render(<BalanceSummaryCard balanceCents={0} hasQueuedChanges={false} />)
    expect(view.getByLabelText(settled)).toBeTruthy()
  })
})
