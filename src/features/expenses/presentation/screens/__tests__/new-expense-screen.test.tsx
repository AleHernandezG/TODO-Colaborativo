import { fireEvent, render } from '@testing-library/react-native'

import { NewExpenseScreen } from '../NewExpenseScreen'

const mockCreateExpense = jest.fn()
const mockShow = jest.fn()
const mockGoBack = jest.fn()
let mockOnline = true
const mockMembers = ['Ana', 'Bea', 'Cruz'].map((username, index) => ({
  id: `m${index + 1}`,
  username,
  isSelf: index === 0,
  isAdmin: index === 0,
  isGuest: false,
  removedAt: null,
}))

jest.mock('expo-router', () => ({ Redirect: () => null }))
jest.mock('@/features/community', () => ({
  useCommunityMembers: () => ({
    data: [
      ...mockMembers,
      { ...mockMembers[2], id: 'm4', username: 'Eva', removedAt: '2026-12-01T10:00:00Z' },
    ],
    refetch: jest.fn(),
  }),
  useActiveCommunityStore: (selector: (state: unknown) => unknown) =>
    selector({ membership: { community: { id: 'home', name: 'Casa' }, username: 'Ana' } }),
}))
jest.mock('@/shared/hooks/use-connection-state', () => ({
  useConnectionState: () => ({ status: 'ok', code: null }),
}))
jest.mock('@/shared/hooks/use-sync-status', () => ({
  useSyncStatus: () => ({ online: mockOnline, pendingChanges: 0 }),
}))
jest.mock('@/shared/hooks/use-snackbar', () => ({ useSnackbar: () => mockShow }))
jest.mock('@/shared/hooks/use-failure-message', () => ({ useFailureMessage: () => jest.fn() }))
jest.mock('../../hooks/use-go-back', () => ({ useGoBack: () => mockGoBack }))
jest.mock('../../hooks/use-create-expense', () => ({
  useCreateExpense: () => ({ mutate: mockCreateExpense }),
}))
jest.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string, values?: { name?: string; description?: string }) =>
      values ? `${key}:${values.name ?? values.description}` : key,
    i18n: { language: 'es' },
  }),
}))

async function open() {
  return render(<NewExpenseScreen />)
}

type View = Awaited<ReturnType<typeof open>>

async function fill(view: View, amount: string, description = 'Farmacia') {
  await fireEvent.changeText(view.getByLabelText('expenses.amountLabel'), amount)
  await fireEvent.changeText(view.getByLabelText('expenses.descriptionLabel'), description)
}

const save = (view: View) =>
  fireEvent.press(view.getByRole('button', { name: 'expenses.saveExpense' }))

describe('NewExpenseScreen', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    mockOnline = true
  })

  it('guarda con coma decimal, en céntimos y repartido entre los activos', async () => {
    const view = await open()
    await fill(view, '9999,99')
    await save(view)

    expect(mockCreateExpense).toHaveBeenCalledWith({
      itemId: null,
      paidByMemberId: 'm1',
      amountCents: 999999,
      description: 'Farmacia',
      shares: [
        { memberId: 'm1', shareCents: 333333 },
        { memberId: 'm2', shareCents: 333333 },
        { memberId: 'm3', shareCents: 333333 },
      ],
    })
    expect(mockGoBack).toHaveBeenCalledTimes(1)
    expect(mockShow).not.toHaveBeenCalled()
  })

  it('dos toques seguidos apuntan un solo gasto', async () => {
    const view = await open()
    await fill(view, '3')
    await save(view)
    await save(view)

    expect(mockCreateExpense).toHaveBeenCalledTimes(1)
  })

  it('enseña a la vez lo que falta y borra cada error al corregirlo', async () => {
    const view = await open()
    await save(view)
    expect(view.getByText('expenses.errors.invalidAmount')).toBeTruthy()
    expect(view.getByText('expenses.errors.descriptionRequired')).toBeTruthy()

    await fireEvent.changeText(view.getByLabelText('expenses.amountLabel'), '5')
    expect(view.queryByText('expenses.errors.invalidAmount')).toBeNull()
    expect(view.getByText('expenses.errors.descriptionRequired')).toBeTruthy()
    expect(mockCreateExpense).not.toHaveBeenCalled()
  })

  it('un céntimo entre tres no se envía y dice que quites a alguien', async () => {
    const view = await open()
    await fill(view, '0,01')
    await save(view)

    expect(view.getByText('expenses.errors.shareTooSmall')).toBeTruthy()
    expect(mockCreateExpense).not.toHaveBeenCalled()
  })

  it('sin red avisa de que se enviará, y no de que está guardado', async () => {
    mockOnline = false
    const view = await open()
    await fill(view, '12,50')
    await save(view)

    expect(mockCreateExpense).toHaveBeenCalledTimes(1)
    expect(mockShow).toHaveBeenCalledWith('expenses.expenseQueued:Farmacia')
  })
})
