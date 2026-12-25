import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, fireEvent, render } from '@testing-library/react-native'
import type { ReactNode } from 'react'

import { MembersScreen } from '../MembersScreen'

let mockOnline = true
let mockStatus = 'ok'
let mockSelfAdmin = true
let mockMembersQuery: Record<string, unknown> = {}
const mockRemove = jest.fn()
const mockSetAdmin = jest.fn()

jest.mock('expo-router', () => ({
  Redirect: () => null,
  useRouter: () => ({ push: jest.fn(), back: jest.fn() }),
}))
jest.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string, values?: { name?: string }) => (values?.name ? `${key}:${values.name}` : key),
    i18n: { language: 'es' },
  }),
}))
jest.mock('@/shared/hooks/use-connection-state', () => ({
  useConnectionState: () => ({ status: mockStatus, code: null }),
}))
jest.mock('@/shared/hooks/use-sync-status', () => ({
  useSyncStatus: () => ({ online: mockOnline, pendingChanges: 0 }),
}))
jest.mock('@/shared/hooks/use-snackbar', () => ({ useSnackbar: () => jest.fn() }))
jest.mock('@/shared/hooks/use-failure-message', () => ({
  useFailureMessage: () => (_cause: unknown, message: string) => `${message} (42501)`,
}))
jest.mock('../../components/JoinCodeCard', () => ({ JoinCodeCard: () => null }))
jest.mock('../../components/ResetMemberPinDialog', () => ({ ResetMemberPinDialog: () => null }))
jest.mock('../../hooks/use-join-code', () => ({ useJoinCode: () => ({ refetch: jest.fn() }) }))
jest.mock('../../hooks/use-my-pin-state', () => ({
  useMyPinState: () => ({ data: 'set', refetch: jest.fn() }),
}))
jest.mock('../../hooks/use-community-members', () => ({
  useCommunityMembers: () => ({ refetch: jest.fn(), ...mockMembersQuery }),
  allCommunityMembersKey: (communityId: string) => ['community-members', communityId],
}))
jest.mock('../../hooks/use-remove-member', () => ({
  useRemoveMember: () => ({ mutate: mockRemove, isPending: false }),
}))
jest.mock('../../hooks/use-set-member-admin', () => ({
  useSetMemberAdmin: () => ({ mutate: mockSetAdmin, isPending: false }),
}))
jest.mock('../../stores/viewers-store', () => ({ useOthersViewing: () => ['Bea'] }))
jest.mock('../../stores/active-community-store', () => ({
  useActiveCommunityStore: (selector: (state: unknown) => unknown) =>
    selector({ membership: { community: { id: 'home', name: 'Casa' }, username: 'Ana' } }),
}))

type MockDialogProps = {
  title: string
  confirmLabel?: string
  onConfirm?: () => void
  children: ReactNode
}

const mockDialog = ({ title, confirmLabel, onConfirm, children }: MockDialogProps) => {
  const { Text, View } = jest.requireActual('react-native')
  return (
    <View>
      <Text>{title}</Text>
      {children}
      {confirmLabel ? <Text onPress={onConfirm}>{confirmLabel}</Text> : null}
    </View>
  )
}
jest.mock('@/shared/ui/Dialog', () => ({
  Dialog: (props: MockDialogProps) => mockDialog(props),
}))
jest.mock('@/shared/ui/PickerDialog', () => ({
  PickerDialog: (props: MockDialogProps) => mockDialog(props),
}))

const hidden = { includeHiddenElements: true }

const client = new QueryClient()
const open = () =>
  render(
    <QueryClientProvider client={client}>
      <MembersScreen />
    </QueryClientProvider>,
  )

describe('MembersScreen', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    mockOnline = true
    mockStatus = 'ok'
    mockSelfAdmin = true
    mockMembersQuery = {
      get data() {
        return [
          { id: 'b', username: 'Bea', isSelf: false, isAdmin: false, isGuest: false },
          { id: 'c', username: 'Carlos', isSelf: false, isAdmin: false, isGuest: true },
          { id: 'a', username: 'Ana', isSelf: true, isAdmin: mockSelfAdmin, isGuest: false },
        ]
      },
    }
  })

  it('dice con palabras quién es cada uno', async () => {
    const view = await open()
    expect(view.getByLabelText('members.selfName:Ana, members.admin · members.hasPin')).toBeTruthy()
    expect(view.getByLabelText('Bea, members.viewing')).toBeTruthy()
    expect(view.getByLabelText('Carlos, members.guest')).toBeTruthy()
  })

  it('sin red no enseña quién está mirando', async () => {
    mockOnline = false
    const view = await open()
    expect(view.getByLabelText('Bea, members.member')).toBeTruthy()
  })

  it('sin red la franja no promete enviar lo que aquí no se encola', async () => {
    mockOnline = false
    mockStatus = 'offline'
    const view = await open()
    expect(view.getByText('members.offline')).toBeTruthy()
    expect(view.queryByText('connection.offline')).toBeNull()
  })

  it('un fallo de carga no se confunde con una lista vacía', async () => {
    mockMembersQuery = { data: undefined, error: new Error('42501') }
    const view = await open()
    expect(view.getByText('members.loadError (42501)')).toBeTruthy()
  })

  it('quien no es admin no tiene opciones ni añade invitados', async () => {
    mockSelfAdmin = false
    const view = await open()
    expect(view.queryByLabelText('members.optionsOf:Bea')).toBeNull()
    expect(view.queryByText('members.addGuest')).toBeNull()
  })

  it('a un invitado solo se le puede quitar', async () => {
    const view = await open()
    await fireEvent.press(view.getByLabelText('members.optionsOf:Carlos'))
    expect(view.getByText('members.removeMember:Carlos', hidden)).toBeTruthy()
    expect(view.queryByText('members.makeAdmin:Carlos', hidden)).toBeNull()
    expect(view.queryByText('members.resetPinOf:Carlos', hidden)).toBeNull()
  })

  it('si no se sabe si el cambio llegó, vuelve a pedir la lista', async () => {
    const refresh = jest.spyOn(client, 'invalidateQueries')
    const view = await open()
    await fireEvent.press(view.getByLabelText('members.optionsOf:Bea'))
    await fireEvent.press(view.getByText('members.makeAdmin:Bea', hidden))
    await act(async () => mockSetAdmin.mock.calls[0][1].onError(new Error('timeout')))
    expect(refresh).toHaveBeenCalledWith({ queryKey: ['community-members', 'home'] })
  })

  it('sin red no lanza ningún cambio y dice que no ha cambiado nada', async () => {
    mockOnline = false
    const view = await open()
    await fireEvent.press(view.getByLabelText('members.optionsOf:Bea'))
    await fireEvent.press(view.getByText('members.makeAdmin:Bea', hidden))
    expect(view.getByText('members.errors.offline', hidden)).toBeTruthy()

    await fireEvent.press(view.getByText('members.removeMember:Bea', hidden))
    await fireEvent.press(view.getByText('members.deleteConfirm', hidden))
    expect(view.getByText('members.errors.offline', hidden)).toBeTruthy()
    expect(mockSetAdmin).not.toHaveBeenCalled()
    expect(mockRemove).not.toHaveBeenCalled()
  })
})
