import { isTestList, newestOfName } from '../lib/test-lists'

describe('isTestList', () => {
  it.each([
    'E2E Maestro',
    'E2E Offline',
    'E2E PIN',
    'E2E PIN cambiar',
    'rls-test-A-1766',
    'rt-test-B-9',
  ])('reconoce «%s»', (name) => expect(isTestList(name)).toBe(true))

  it.each([
    'Casa',
    'E2E',
    'E2E PIN de casa',
    'e2e maestro',
    'Compra rls-test-A-1',
    'rls-test-familia',
  ])('deja fuera «%s»', (name) => expect(isTestList(name)).toBe(false))
})

describe('newestOfName', () => {
  it('elige la más reciente entre las que se llaman igual', () => {
    const lists = [
      { id: 'a', name: 'E2E PIN', createdAt: '2026-11-02T10:00:00Z' },
      { id: 'b', name: 'E2E PIN', createdAt: '2026-11-03T10:00:00Z' },
      { id: 'c', name: 'E2E Maestro', createdAt: '2026-12-03T10:00:00Z' },
    ]
    expect(newestOfName(lists, 'E2E PIN')?.id).toBe('b')
  })
})
