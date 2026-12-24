import {
  countBuildsInMonth,
  formatUsageLine,
  parseDatabaseSize,
  usageLevel,
} from '../lib/usage-report'

const table = [
  'Initialising login role...',
  '   Name     | Database Size | Total Index Size ',
  '  ----------|---------------|------------------',
  '   postgres | 26 MB         | 7088 kB          ',
].join('\n')

describe('parseDatabaseSize', () => {
  it('lee la columna de la tabla que imprime la CLI', () => {
    expect(parseDatabaseSize(table)).toBe(26)
  })

  it('lee también la salida en JSON', () => {
    expect(parseDatabaseSize('[{"database_size":"512 kB"}]')).toBe(0.5)
  })

  it('devuelve null si la salida no trae el tamaño', () => {
    expect(parseDatabaseSize('connection refused')).toBeNull()
  })
})

describe('countBuildsInMonth', () => {
  it('cuenta solo los del mes en curso', () => {
    const builds = [
      { createdAt: '2026-12-01T08:00:00.000Z' },
      { createdAt: '2026-11-30T23:00:00.000Z' },
      { createdAt: '2025-12-10T08:00:00.000Z' },
    ]
    expect(countBuildsInMonth(builds, new Date('2026-12-24T00:00:00Z'))).toBe(1)
  })
})

describe('usageLevel', () => {
  it.each([
    [49, 'ok'],
    [50, 'watch'],
    [79, 'watch'],
    [80, 'alert'],
    [120, 'alert'],
    [null, 'unknown'],
  ])('%s de 100 es %s', (used, expected) => {
    expect(usageLevel({ used, limit: 100 })).toBe(expected)
  })

  it('no presenta como bueno lo que no se pudo medir', () => {
    expect(formatUsageLine({ name: 'Base', used: null, limit: 500, unit: 'MB' })).toContain(
      'no se pudo medir',
    )
  })
})
