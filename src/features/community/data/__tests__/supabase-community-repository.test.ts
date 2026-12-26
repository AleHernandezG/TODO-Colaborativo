import NetInfo from '@react-native-community/netinfo'

import { OfflineError } from '@/shared/lib/network'
import { supabase } from '@/shared/lib/supabase'

import { supabaseCommunityRepository } from '../supabase-community-repository'

jest.mock('@/shared/lib/supabase', () => ({
  supabase: {
    rpc: jest.fn(),
    from: jest.fn(),
    auth: {
      getSession: jest.fn().mockResolvedValue({ data: { session: { user: { id: 'u1' } } } }),
    },
    channel: jest.fn(),
    removeChannel: jest.fn(),
  },
}))

const rpc = supabase.rpc as jest.Mock
const from = supabase.from as jest.Mock
const channel = supabase.channel as jest.Mock
const removeChannel = supabase.removeChannel as jest.Mock
const getSession = supabase.auth.getSession as jest.Mock
const netInfoFetch = NetInfo.fetch as jest.Mock

function mockCommunityRow(row: unknown, error: unknown = null) {
  from.mockReturnValue({
    select: () => ({ eq: () => ({ single: () => Promise.resolve({ data: row, error }) }) }),
  })
}

beforeEach(() => {
  jest.clearAllMocks()
  netInfoFetch.mockResolvedValue({ isConnected: true })
})

describe('sin conexión', () => {
  beforeEach(() => {
    netInfoFetch.mockResolvedValue({ isConnected: false })
  })

  it('no llega a llamar a create_community', async () => {
    await expect(
      supabaseCommunityRepository.create({ name: 'Casa', username: 'Ana', pin: '1234' }),
    ).rejects.toBeInstanceOf(OfflineError)
    expect(rpc).not.toHaveBeenCalled()
  })

  it('no llega a llamar a join_community', async () => {
    await expect(
      supabaseCommunityRepository.join({ joinCode: 'PAN-42XK', username: 'Ana', pin: '1234' }),
    ).rejects.toBeInstanceOf(OfflineError)
    expect(rpc).not.toHaveBeenCalled()
  })

  it('no llega a leer el código de invitación', async () => {
    await expect(supabaseCommunityRepository.getJoinCode('c1')).rejects.toBeInstanceOf(OfflineError)
    expect(from).not.toHaveBeenCalled()
  })

  it('no llega a leer mis listas', async () => {
    await expect(supabaseCommunityRepository.listMine()).rejects.toBeInstanceOf(OfflineError)
    expect(from).not.toHaveBeenCalled()
  })

  it('no llega a rotar el código', async () => {
    await expect(supabaseCommunityRepository.rotateJoinCode('c1')).rejects.toBeInstanceOf(
      OfflineError,
    )
    expect(rpc).not.toHaveBeenCalled()
  })
})

describe('create', () => {
  it('devuelve la comunidad con el código que generó la base de datos', async () => {
    rpc.mockResolvedValue({
      data: [{ community_id: 'c1', join_code: 'PAN-42XK' }],
      error: null,
    })

    await expect(
      supabaseCommunityRepository.create({ name: 'Casa', username: 'Ana', pin: '1234' }),
    ).resolves.toEqual({
      community: { id: 'c1', name: 'Casa', joinCode: 'PAN-42XK' },
      username: 'Ana',
    })
    expect(rpc).toHaveBeenCalledWith('create_community', {
      p_name: 'Casa',
      p_username: 'Ana',
      p_pin: '1234',
    })
  })

  it('falla con un mensaje que dice qué pasó', async () => {
    rpc.mockResolvedValue({ data: null, error: { message: 'sin conexión' } })

    await expect(
      supabaseCommunityRepository.create({ name: 'Casa', username: 'Ana', pin: '1234' }),
    ).rejects.toThrow('sin conexión')
  })
})

describe('join', () => {
  it('lee la comunidad cuando el estado es ok', async () => {
    rpc.mockResolvedValue({ data: [{ status: 'ok', community_id: 'c1' }], error: null })
    mockCommunityRow({ id: 'c1', name: 'Casa', join_code: 'PAN-42XK' })

    await expect(
      supabaseCommunityRepository.join({ joinCode: 'PAN-42XK', username: 'Ana', pin: '1234' }),
    ).resolves.toEqual({
      status: 'ok',
      membership: { community: { id: 'c1', name: 'Casa', joinCode: 'PAN-42XK' }, username: 'Ana' },
    })
    expect(rpc).toHaveBeenCalledWith('join_community', {
      p_join_code: 'PAN-42XK',
      p_username: 'Ana',
      p_pin: '1234',
    })
  })

  it('devuelve el estado de código inválido sin leer nada más', async () => {
    rpc.mockResolvedValue({
      data: [{ status: 'invalid_join_code', community_id: null }],
      error: null,
    })

    await expect(
      supabaseCommunityRepository.join({ joinCode: 'ZZZ-9999', username: 'Ana', pin: '1234' }),
    ).resolves.toEqual({ status: 'invalid_join_code' })
    expect(from).not.toHaveBeenCalled()
  })

  it('devuelve el estado de PIN erróneo', async () => {
    rpc.mockResolvedValue({
      data: [{ status: 'invalid_pin', community_id: null }],
      error: null,
    })

    await expect(
      supabaseCommunityRepository.join({ joinCode: 'PAN-42XK', username: 'Ana', pin: '0000' }),
    ).resolves.toEqual({ status: 'wrong_pin' })
    expect(from).not.toHaveBeenCalled()
  })

  it('devuelve el estado del rate limit', async () => {
    rpc.mockResolvedValue({
      data: [{ status: 'too_many_attempts', community_id: null }],
      error: null,
    })

    await expect(
      supabaseCommunityRepository.join({ joinCode: 'ZZZ-9999', username: 'Ana', pin: '1234' }),
    ).resolves.toEqual({ status: 'too_many_attempts' })
  })

  it('no se traga un estado que no conoce', async () => {
    rpc.mockResolvedValue({ data: [{ status: 'community_full', community_id: null }], error: null })

    await expect(
      supabaseCommunityRepository.join({ joinCode: 'PAN-42XK', username: 'Ana', pin: '1234' }),
    ).rejects.toThrow('community_full')
  })

  it('falla si entró pero no puede leer la comunidad', async () => {
    rpc.mockResolvedValue({ data: [{ status: 'ok', community_id: 'c1' }], error: null })
    mockCommunityRow(null, { message: 'permiso denegado' })

    await expect(
      supabaseCommunityRepository.join({ joinCode: 'PAN-42XK', username: 'Ana', pin: '1234' }),
    ).rejects.toThrow('permiso denegado')
  })

  it('devuelve el estado de código caducado sin leer nada más', async () => {
    rpc.mockResolvedValue({
      data: [{ status: 'expired_join_code', community_id: null }],
      error: null,
    })

    await expect(
      supabaseCommunityRepository.join({ joinCode: 'PAN-42XK', username: 'Ana', pin: '1234' }),
    ).resolves.toEqual({ status: 'expired_join_code' })
    expect(from).not.toHaveBeenCalled()
  })
})

describe('listMine', () => {
  function mockMyRows(rows: unknown, error: unknown = null) {
    const isMock = jest.fn().mockResolvedValue({ data: rows, error })
    const eqMock = jest.fn().mockReturnValue({ is: isMock })
    const selectMock = jest.fn().mockReturnValue({ eq: eqMock })
    from.mockReturnValue({ select: selectMock })
    return { selectMock, eqMock, isMock }
  }

  it('devuelve una pertenencia por cada lista en la que estoy', async () => {
    const { selectMock } = mockMyRows([
      { username: 'Ana', communities: { id: 'c1', name: 'Casa', join_code: 'PAN-42XK' } },
      { username: 'Anita', communities: { id: 'c2', name: 'Piso', join_code: 'SAL-77QR' } },
    ])

    await expect(supabaseCommunityRepository.listMine()).resolves.toEqual([
      { community: { id: 'c1', name: 'Casa', joinCode: 'PAN-42XK' }, username: 'Ana' },
      { community: { id: 'c2', name: 'Piso', joinCode: 'SAL-77QR' }, username: 'Anita' },
    ])
    expect(from).toHaveBeenCalledWith('members')
    expect(selectMock).toHaveBeenCalledWith('username, communities(id, name, join_code)')
  })

  it('pide solo mis filas y deja fuera las listas de las que me quitaron', async () => {
    const { eqMock, isMock } = mockMyRows([])

    await supabaseCommunityRepository.listMine()

    expect(eqMock).toHaveBeenCalledWith('auth_user_id', 'u1')
    expect(isMock).toHaveBeenCalledWith('removed_at', null)
  })

  it('devuelve una lista vacía si no estoy en ninguna', async () => {
    mockMyRows(null)

    await expect(supabaseCommunityRepository.listMine()).resolves.toEqual([])
  })

  it('falla sin preguntar al servidor si no hay sesión', async () => {
    getSession.mockResolvedValueOnce({ data: { session: null } })

    await expect(supabaseCommunityRepository.listMine()).rejects.toMatchObject({
      operation: 'members.selectMine',
    })
    expect(from).not.toHaveBeenCalled()
  })

  it('envuelve el error del servidor con su operación y su código', async () => {
    mockMyRows(null, { message: 'permission denied', code: '42501' })

    await expect(supabaseCommunityRepository.listMine()).rejects.toMatchObject({
      operation: 'members.selectMine',
      code: '42501',
    })
  })

  it('lanza si una fila llega sin su comunidad en vez de inventarse una lista', async () => {
    mockMyRows([{ username: 'Ana', communities: null }])

    const failure = await supabaseCommunityRepository.listMine().catch((cause: unknown) => cause)
    expect(failure).toMatchObject({ operation: 'members.selectMine' })
    expect(`${String(failure)} ${JSON.stringify(failure)}`).not.toContain('Ana')
  })
})

describe('getJoinCode', () => {
  it('devuelve el código con su fecha de caducidad', async () => {
    mockCommunityRow({ join_code: 'PAN-42XK', join_code_expires_at: '2026-08-12T10:00:00Z' })

    await expect(supabaseCommunityRepository.getJoinCode('c1')).resolves.toEqual({
      code: 'PAN-42XK',
      expiresAt: '2026-08-12T10:00:00Z',
    })
  })

  it('falla con un mensaje que dice qué pasó', async () => {
    mockCommunityRow(null, { message: 'permiso denegado' })

    await expect(supabaseCommunityRepository.getJoinCode('c1')).rejects.toThrow('permiso denegado')
  })
})

describe('rotateJoinCode', () => {
  it('devuelve el código nuevo que generó la base de datos', async () => {
    rpc.mockResolvedValue({
      data: [{ join_code: 'TRE-88MW', expires_at: '2026-08-12T10:00:00Z' }],
      error: null,
    })

    await expect(supabaseCommunityRepository.rotateJoinCode('c1')).resolves.toEqual({
      code: 'TRE-88MW',
      expiresAt: '2026-08-12T10:00:00Z',
    })
    expect(rpc).toHaveBeenCalledWith('rotate_join_code', { p_community_id: 'c1' })
  })

  it('falla si no eres miembro de esa lista', async () => {
    rpc.mockResolvedValue({ data: null, error: { message: 'not_a_member' } })

    await expect(supabaseCommunityRepository.rotateJoinCode('c1')).rejects.toThrow('not_a_member')
  })

  it('falla si la rpc no devuelve ningún código', async () => {
    rpc.mockResolvedValue({ data: [], error: null })

    await expect(supabaseCommunityRepository.rotateJoinCode('c1')).rejects.toThrow(
      'no devolvió ningún código',
    )
  })
})

describe('listMembers', () => {
  it('filtra miembros activos por defecto y mapea campos', async () => {
    const isMock = jest.fn().mockResolvedValue({
      data: [
        {
          id: 'm1',
          username: 'Ana',
          auth_user_id: 'u1',
          is_admin: true,
          removed_at: null,
        },
        {
          id: 'm2',
          username: 'Carlos',
          auth_user_id: null,
          is_admin: false,
          removed_at: null,
        },
      ],
      error: null,
    })

    from.mockReturnValue({
      select: () => ({
        eq: () => ({
          order: () => ({
            is: isMock,
          }),
        }),
      }),
    })

    const members = await supabaseCommunityRepository.listMembers('c1')

    expect(isMock).toHaveBeenCalledWith('removed_at', null)
    expect(members).toEqual([
      {
        id: 'm1',
        username: 'Ana',
        isSelf: true,
        isAdmin: true,
        isGuest: false,
        removedAt: null,
      },
      {
        id: 'm2',
        username: 'Carlos',
        isSelf: false,
        isAdmin: false,
        isGuest: true,
        removedAt: null,
      },
    ])
  })

  it('permite incluir archivados cuando se especifica', async () => {
    const orderMock = jest.fn().mockResolvedValue({
      data: [
        {
          id: 'm1',
          username: 'Ana',
          auth_user_id: 'u1',
          is_admin: true,
          removed_at: null,
        },
        {
          id: 'm2',
          username: 'Bruno',
          auth_user_id: 'u2',
          is_admin: false,
          removed_at: '2026-09-04T10:00:00Z',
        },
      ],
      error: null,
    })

    from.mockReturnValue({
      select: () => ({
        eq: () => ({
          order: orderMock,
        }),
      }),
    })

    const members = await supabaseCommunityRepository.listMembers('c1', { includeArchived: true })

    expect(members).toHaveLength(2)
    expect(members[1]?.removedAt).toBe('2026-09-04T10:00:00Z')
  })
})

describe('removeMember', () => {
  it('llama a la RPC remove_member y devuelve el estado', async () => {
    rpc.mockResolvedValue({
      data: [{ status: 'deleted' }],
      error: null,
    })

    const result = await supabaseCommunityRepository.removeMember('c1', 'm2')

    expect(rpc).toHaveBeenCalledWith('remove_member', {
      p_community_id: 'c1',
      p_member_id: 'm2',
    })
    expect(result).toEqual({ status: 'deleted' })
  })

  it('lanza error si la RPC falla', async () => {
    rpc.mockResolvedValue({
      data: null,
      error: { message: 'cannot_remove_self' },
    })

    await expect(supabaseCommunityRepository.removeMember('c1', 'm1')).rejects.toThrow(
      'cannot_remove_self',
    )
  })
})

describe('setMemberAdmin', () => {
  it('llama a la RPC set_member_admin con el valor booleano', async () => {
    rpc.mockResolvedValue({ error: null })

    await supabaseCommunityRepository.setMemberAdmin('c1', 'm2', true)

    expect(rpc).toHaveBeenCalledWith('set_member_admin', {
      p_community_id: 'c1',
      p_member_id: 'm2',
      p_is_admin: true,
    })
  })
})

describe('addGuestMember', () => {
  it('llama a la RPC add_guest_member y devuelve el miembro invitado', async () => {
    rpc.mockResolvedValue({
      data: [{ id: 'g1', username: 'Marcos' }],
      error: null,
    })

    const result = await supabaseCommunityRepository.addGuestMember('c1', 'Marcos')

    expect(rpc).toHaveBeenCalledWith('add_guest_member', {
      p_community_id: 'c1',
      p_username: 'Marcos',
    })
    expect(result).toEqual({
      id: 'g1',
      username: 'Marcos',
      isSelf: false,
      isAdmin: false,
      isGuest: true,
      removedAt: null,
    })
  })
})

describe('subscribeMembers', () => {
  type FakeChannel = {
    on: jest.Mock
    subscribe: jest.Mock
  }

  function mockChannel() {
    const listeners: { config: Record<string, unknown>; handler: () => void }[] = []
    let statusCallback: ((status: string) => void) | undefined
    const built: FakeChannel = {
      on: jest.fn((_event: string, config: Record<string, unknown>, handler: () => void) => {
        listeners.push({ config, handler })
        return built
      }),
      subscribe: jest.fn((callback: (status: string) => void) => {
        statusCallback = callback
        return built
      }),
    }
    channel.mockReturnValue(built)
    return { built, listeners, emitStatus: (status: string) => statusCallback?.(status) }
  }

  it('escucha solo los cambios de su comunidad', () => {
    const { listeners } = mockChannel()

    supabaseCommunityRepository.subscribeMembers('c1', {
      onChange: jest.fn(),
      onStatus: jest.fn(),
    })

    expect(channel).toHaveBeenCalledWith('members:c1')
    expect(listeners).toHaveLength(1)
    expect(listeners[0].config).toEqual({
      event: '*',
      schema: 'public',
      table: 'members',
      filter: 'community_id=eq.c1',
    })
  })

  it('avisa de cada cambio sin mirar el contenido del evento', () => {
    const { listeners } = mockChannel()
    const onChange = jest.fn()

    supabaseCommunityRepository.subscribeMembers('c1', { onChange, onStatus: jest.fn() })
    listeners[0].handler()
    listeners[0].handler()

    expect(onChange).toHaveBeenCalledTimes(2)
  })

  it('traduce el estado del canal a conectado o desconectado', () => {
    const { emitStatus } = mockChannel()
    const onStatus = jest.fn()

    supabaseCommunityRepository.subscribeMembers('c1', { onChange: jest.fn(), onStatus })

    emitStatus('SUBSCRIBED')
    expect(onStatus).toHaveBeenLastCalledWith('connected')

    for (const status of ['CHANNEL_ERROR', 'TIMED_OUT', 'CLOSED']) {
      emitStatus(status)
      expect(onStatus).toHaveBeenLastCalledWith('disconnected')
    }
  })

  it('la función que devuelve cierra el canal', () => {
    const { built } = mockChannel()

    const unsubscribe = supabaseCommunityRepository.subscribeMembers('c1', {
      onChange: jest.fn(),
      onStatus: jest.fn(),
    })

    expect(removeChannel).not.toHaveBeenCalled()
    unsubscribe()
    expect(removeChannel).toHaveBeenCalledWith(built)
  })
})

describe('join sin community_id', () => {
  it('distingue un ok sin lista de un estado desconocido', async () => {
    rpc.mockResolvedValue({ data: [{ status: 'ok', community_id: null }], error: null })

    await expect(
      supabaseCommunityRepository.join({ joinCode: 'PAN-42XK', username: 'Ana', pin: '1234' }),
    ).rejects.toThrow('ok sin community_id')
  })
})

describe('PIN sin conexión', () => {
  beforeEach(() => {
    netInfoFetch.mockResolvedValue({ isConnected: false })
  })

  it('no pregunta el estado del PIN', async () => {
    await expect(supabaseCommunityRepository.getMyPinState('c1')).rejects.toBeInstanceOf(
      OfflineError,
    )
    expect(rpc).not.toHaveBeenCalled()
  })

  it('no intenta fijar el PIN', async () => {
    await expect(
      supabaseCommunityRepository.setMyPin({ communityId: 'c1', newPin: '1234' }),
    ).rejects.toBeInstanceOf(OfflineError)
    expect(rpc).not.toHaveBeenCalled()
  })

  it('no intenta restablecer un PIN', async () => {
    await expect(supabaseCommunityRepository.resetMemberPin('c1', 'm2')).rejects.toBeInstanceOf(
      OfflineError,
    )
    expect(rpc).not.toHaveBeenCalled()
  })
})

describe('getMyPinState', () => {
  it.each(['none', 'exposed', 'set'])('devuelve %s tal cual', async (state) => {
    rpc.mockResolvedValue({ data: state, error: null })

    await expect(supabaseCommunityRepository.getMyPinState('c1')).resolves.toBe(state)
    expect(rpc).toHaveBeenCalledWith('my_member_pin_state', { p_community_id: 'c1' })
  })

  it('no se traga un estado que no conoce', async () => {
    rpc.mockResolvedValue({ data: 'locked', error: null })

    await expect(supabaseCommunityRepository.getMyPinState('c1')).rejects.toThrow('locked')
  })

  it('envuelve el error del servidor con su operación', async () => {
    rpc.mockResolvedValue({ data: null, error: { message: 'boom', code: '500' } })

    await expect(supabaseCommunityRepository.getMyPinState('c1')).rejects.toMatchObject({
      operation: 'my_member_pin_state',
      code: '500',
    })
  })
})

describe('setMyPin', () => {
  it('manda el PIN actual solo cuando lo hay', async () => {
    rpc.mockResolvedValue({ data: [{ status: 'ok' }], error: null })

    await supabaseCommunityRepository.setMyPin({ communityId: 'c1', newPin: '1234' })
    await supabaseCommunityRepository.setMyPin({
      communityId: 'c1',
      newPin: '1234',
      currentPin: '9876',
    })

    expect(rpc).toHaveBeenNthCalledWith(1, 'set_member_pin', {
      p_community_id: 'c1',
      p_new_pin: '1234',
    })
    expect(rpc).toHaveBeenNthCalledWith(2, 'set_member_pin', {
      p_community_id: 'c1',
      p_new_pin: '1234',
      p_current_pin: '9876',
    })
  })

  it.each(['ok', 'invalid_pin', 'wrong_pin', 'too_many_attempts'])(
    'devuelve el estado %s',
    async (status) => {
      rpc.mockResolvedValue({ data: [{ status }], error: null })

      await expect(
        supabaseCommunityRepository.setMyPin({ communityId: 'c1', newPin: '1234' }),
      ).resolves.toEqual({ status })
    },
  )

  it('no se traga un estado que no conoce', async () => {
    rpc.mockResolvedValue({ data: [{ status: 'pin_expired' }], error: null })

    await expect(
      supabaseCommunityRepository.setMyPin({ communityId: 'c1', newPin: '1234' }),
    ).rejects.toThrow('pin_expired')
  })

  it('falla si la RPC no devuelve ningún estado', async () => {
    rpc.mockResolvedValue({ data: [], error: null })

    await expect(
      supabaseCommunityRepository.setMyPin({ communityId: 'c1', newPin: '1234' }),
    ).rejects.toThrow('ningún estado')
  })

  it('deja ver el código cuando no eres miembro', async () => {
    rpc.mockResolvedValue({ data: null, error: { message: 'not_a_member', code: 'P0001' } })

    await expect(
      supabaseCommunityRepository.setMyPin({ communityId: 'c1', newPin: '1234' }),
    ).rejects.toMatchObject({ operation: 'set_member_pin', code: 'P0001' })
  })
})

describe('resetMemberPin', () => {
  it('devuelve el PIN temporal', async () => {
    rpc.mockResolvedValue({ data: [{ temp_pin: '0427' }], error: null })

    await expect(supabaseCommunityRepository.resetMemberPin('c1', 'm2')).resolves.toEqual({
      tempPin: '0427',
    })
    expect(rpc).toHaveBeenCalledWith('reset_member_pin', {
      p_community_id: 'c1',
      p_member_id: 'm2',
    })
  })

  it('no enseña un PIN temporal mal formado', async () => {
    rpc.mockResolvedValue({ data: [{ temp_pin: '427' }], error: null })

    await expect(supabaseCommunityRepository.resetMemberPin('c1', 'm2')).rejects.toThrow(
      'cuatro cifras',
    )
  })

  it('no enseña un PIN temporal que no es texto', async () => {
    rpc.mockResolvedValue({ data: [{ temp_pin: 427 }], error: null })

    await expect(supabaseCommunityRepository.resetMemberPin('c1', 'm2')).rejects.toThrow(
      'cuatro cifras',
    )
  })

  it('falla si la RPC no devuelve nada', async () => {
    rpc.mockResolvedValue({ data: [], error: null })

    await expect(supabaseCommunityRepository.resetMemberPin('c1', 'm2')).rejects.toThrow(
      'ningún PIN temporal',
    )
  })

  it.each([
    ['forbidden_not_admin', '42501'],
    ['member_not_found', 'P0002'],
    ['cannot_reset_self', 'P0003'],
  ])('deja ver el código de %s', async (message, code) => {
    rpc.mockResolvedValue({ data: null, error: { message, code } })

    await expect(supabaseCommunityRepository.resetMemberPin('c1', 'm2')).rejects.toMatchObject({
      operation: 'reset_member_pin',
      code,
    })
  })
})
