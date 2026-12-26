import { fireEvent, render, screen } from '@testing-library/react-native'

import { useLostCommunityStore } from '../../stores/lost-community-store'
import { LostCommunityCard } from '../LostCommunityCard'

const mockPush = jest.fn()

jest.mock('expo-router', () => ({ useRouter: () => ({ push: mockPush }) }))
jest.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key }) }))

const lost = (lostAt: number) => ({
  communityName: 'Casa',
  joinCode: 'PAN-42XK',
  username: 'Ana',
  lostAt,
})

beforeEach(() => {
  mockPush.mockClear()
  useLostCommunityStore.setState({ lost: lost(Date.now()) })
})

describe('LostCommunityCard', () => {
  it('lleva a unirse sin poner el código en la ruta', async () => {
    await render(<LostCommunityCard />)
    await fireEvent.press(screen.getByRole('button', { name: 'lists.lost.recover' }))
    expect(mockPush).toHaveBeenCalledWith({ pathname: '/join', params: { recover: '1' } })
  })

  it('descartar la borra del móvil', async () => {
    await render(<LostCommunityCard />)
    await fireEvent.press(screen.getByRole('button', { name: 'lists.lost.discard' }))
    expect(useLostCommunityStore.getState().lost).toBeNull()
    expect(screen.queryByText('lists.lost.title')).toBeNull()
  })

  it('la caducada ni se enseña ni se queda guardada', async () => {
    useLostCommunityStore.setState({ lost: lost(0) })
    await render(<LostCommunityCard />)
    expect(screen.queryByText('lists.lost.title')).toBeNull()
    expect(useLostCommunityStore.getState().lost).toBeNull()
  })
})
