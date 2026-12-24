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

export type ListOwner = { communityId: string; authUserId: string | null }
export type ImageUse = { communityId: string; imagePath: string | null }

export function findSharedWithRealLists(
  targetIds: string[],
  testIds: string[],
  members: ListOwner[],
  images: ImageUse[],
): { users: string[]; images: string[] } {
  const targets = new Set(targetIds)
  const tests = new Set(testIds)
  const usersInTargets = new Set(
    members.filter(({ communityId }) => targets.has(communityId)).map((m) => m.authUserId),
  )
  const users = members
    .filter(
      ({ communityId, authUserId }) => !tests.has(communityId) && usersInTargets.has(authUserId),
    )
    .map(({ authUserId }) => authUserId)
    .filter((id): id is string => id !== null)
  const imagesUsedElsewhere = images
    .filter(({ communityId }) => !targets.has(communityId))
    .map(({ imagePath }) => imagePath)
    .filter((path): path is string => path !== null && targets.has(path.split('/')[0]))
  return { users: [...new Set(users)], images: imagesUsedElsewhere }
}
