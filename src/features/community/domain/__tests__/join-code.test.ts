import { isValidJoinCode, joinCodeExpiry, normalizeJoinCode, readJoinCode } from '../join-code'

describe('normalizeJoinCode', () => {
  it('pone el guion donde toca', () => {
    expect(normalizeJoinCode('pan42xk')).toBe('PAN-42XK')
  })

  it('acepta el código ya formateado', () => {
    expect(normalizeJoinCode('PAN-42XK')).toBe('PAN-42XK')
  })

  it('descarta los caracteres que nunca aparecen en un código', () => {
    expect(normalizeJoinCode('P0AN I42XK')).toBe('PAN-42XK')
  })

  it('no deja escribir más allá de los siete caracteres', () => {
    expect(normalizeJoinCode('PAN42XKZZZZ')).toBe('PAN-42XK')
  })

  it('no mete el guion mientras el código está a medias', () => {
    expect(normalizeJoinCode('PA')).toBe('PA')
  })
})

describe('readJoinCode', () => {
  it.each([
    ['en minúsculas', 'pan-42xk'],
    ['con espacios alrededor', '  PAN-42XK '],
    ['con un espacio en vez de guion', 'PAN 42XK'],
    ['sin guion', 'pan42xk'],
  ])('acepta el código pegado %s', (_case, raw) => {
    expect(readJoinCode(raw)).toEqual({ code: 'PAN-42XK', hasLookalike: false })
  })

  it('saca el código del mensaje de invitación entero', () => {
    expect(readJoinCode('Entra en mi lista de la compra «Casa 10» con el código PAN-42XK')).toEqual(
      { code: 'PAN-42XK', hasLookalike: false },
    )
  })

  it('se queda con el último si el nombre de la lista parece otro código', () => {
    expect(readJoinCode('Join my shopping list "Sab-cena" with the code PAN-42XK').code).toBe(
      'PAN-42XK',
    )
  })

  it.each(['O', '0', 'I', '1', 'o', 'i'])('avisa al teclear %s y no la escribe', (typed) => {
    expect(readJoinCode(`PAN-4${typed}`)).toEqual({ code: 'PAN-4', hasLookalike: true })
  })

  it('deja de avisar con la siguiente letra que vale', () => {
    expect(readJoinCode('PAN-42')).toEqual({ code: 'PAN-42', hasLookalike: false })
  })

  it('no escribe más allá del código completo', () => {
    expect(readJoinCode('PAN-42XKZ').code).toBe('PAN-42XK')
  })
})

describe('isValidJoinCode', () => {
  it('acepta un código completo', () => {
    expect(isValidJoinCode('PAN-42XK')).toBe(true)
  })

  it('rechaza un código a medias', () => {
    expect(isValidJoinCode('PAN-42')).toBe(false)
  })

  it('rechaza los caracteres ambiguos', () => {
    expect(isValidJoinCode('PAN-42O1')).toBe(false)
  })

  it('rechaza el código sin guion', () => {
    expect(isValidJoinCode('PAN42XK')).toBe(false)
  })
})

describe('joinCodeExpiry', () => {
  const now = new Date('2026-08-05T10:00:00Z')

  it('cuenta los días completos que quedan', () => {
    expect(joinCodeExpiry('2026-08-12T10:00:00Z', now)).toEqual({ status: 'valid', daysLeft: 7 })
  })

  it('redondea hacia abajo: día y medio son un día', () => {
    expect(joinCodeExpiry('2026-08-06T22:00:00Z', now)).toEqual({ status: 'valid', daysLeft: 1 })
  })

  it('da cero días cuando caduca hoy mismo', () => {
    expect(joinCodeExpiry('2026-08-05T23:00:00Z', now)).toEqual({ status: 'valid', daysLeft: 0 })
  })

  it('caduca justo al llegar la hora', () => {
    expect(joinCodeExpiry('2026-08-05T10:00:00Z', now)).toEqual({ status: 'expired' })
  })

  it('trata como caducado lo que ya pasó', () => {
    expect(joinCodeExpiry('2026-08-04T10:00:00Z', now)).toEqual({ status: 'expired' })
  })

  it('no se cree una fecha que no lo es', () => {
    expect(joinCodeExpiry('mañana', now)).toEqual({ status: 'expired' })
  })
})
