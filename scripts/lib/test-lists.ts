export type TestList = {
  id: string
  name: string
  createdAt: string
}

const MAESTRO_LISTS = new Set(['E2E Maestro', 'E2E Offline', 'E2E PIN', 'E2E PIN cambiar'])
const SCRIPT_LIST = /^(rls|rt)-test-(A|B|legacy|multi|host)-/

export function isTestList(name: string): boolean {
  return MAESTRO_LISTS.has(name) || SCRIPT_LIST.test(name)
}

export function newestOfName(lists: TestList[], name: string): TestList | null {
  return (
    lists
      .filter((list) => list.name === name)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0] ?? null
  )
}
