import { createHash } from 'node:crypto'

import { createAdminClient, IMAGE_BUCKETS } from './lib/supabase-admin.mjs'
import { findSharedWithRealLists, isTestList, newestOfName } from './lib/test-lists.ts'

const PHONE_LIST = 'E2E PIN'
const admin = createAdminClient('test-lists')
const deleteFlag = process.argv.indexOf('--delete')
const requestedCode = deleteFlag === -1 ? null : (process.argv[deleteFlag + 1] ?? '')

const readCommunities = () => admin.select('communities?select=id,name,created_at&order=created_at')

const [communities, members, items, recipes, expenses, settlements] = await Promise.all([
  readCommunities(),
  admin.select('members?select=id,community_id,auth_user_id&order=id'),
  admin.select('items?select=id,community_id,image_path&order=id'),
  admin.select('recipes?select=id,community_id,image_path&order=id'),
  admin.select('expenses?select=id,community_id&order=id'),
  admin.select('settlements?select=id,community_id&order=id'),
])

const lists = communities
  .filter(({ name }) => isTestList(name))
  .map(({ id, name, created_at: createdAt }) => ({ id, name, createdAt }))
const keep = newestOfName(lists, PHONE_LIST)
const targets = lists.filter(({ id }) => id !== keep?.id)
const countIn = (rows, id) => rows.filter((row) => row.community_id === id).length

async function readPhotos(list) {
  const folders = await Promise.all(
    IMAGE_BUCKETS.map((bucket) => admin.listFolder(bucket, list.id)),
  )
  return IMAGE_BUCKETS.map((bucket, index) => ({
    bucket,
    paths: folders[index].map((file) => `${list.id}/${file.name}`),
  }))
}

const photos = new Map()
for (let i = 0; i < lists.length; i += 10) {
  const batch = lists.slice(i, i + 10)
  const found = await Promise.all(batch.map(readPhotos))
  batch.forEach((list, index) => photos.set(list.id, found[index]))
}
const countPhotos = (id) => photos.get(id).reduce((sum, { paths }) => sum + paths.length, 0)

console.log(`${communities.length} listas en total, ${lists.length} de prueba.\n`)
console.table(
  lists.map((list) => ({
    lista: list.name,
    creada: list.createdAt.slice(0, 16).replace('T', ' '),
    miembros: countIn(members, list.id),
    artículos: countIn(items, list.id),
    recetas: countIn(recipes, list.id),
    gastos: countIn(expenses, list.id),
    pagos: countIn(settlements, list.id),
    fotos: countPhotos(list.id),
    propuesta: list.id === keep?.id ? 'conservar' : 'borrar',
    id: list.id,
  })),
)

const total = (rows) => targets.reduce((sum, { id }) => sum + countIn(rows, id), 0)
console.log(
  `\nSe borrarían ${targets.length} listas, con ${total(members)} miembros, ${total(items)}`,
)
console.log(
  `artículos, ${total(recipes)} recetas, ${total(expenses)} gastos, ${total(settlements)} pagos y`,
)
console.log(
  `${targets.reduce((sum, { id }) => sum + countPhotos(id), 0)} fotos. Quedarían ${communities.length - targets.length} listas.`,
)
if (keep) console.log(`Se conserva «${keep.name}» ${keep.id}, la más reciente: es la del POCO.`)

const shared = findSharedWithRealLists(
  targets.map(({ id }) => id),
  lists.map(({ id }) => id),
  members.map((row) => ({ communityId: row.community_id, authUserId: row.auth_user_id })),
  [...items, ...recipes].map((row) => ({
    communityId: row.community_id,
    imagePath: row.image_path,
  })),
)
console.log(`Usuarios de estas listas que también están en una de verdad: ${shared.users.length}.`)
console.log(`Fotos de estas listas que usa otra que se queda: ${shared.images.length}.`)

const code = createHash('sha256')
  .update(
    targets
      .map(({ id }) => id)
      .sort()
      .join(),
  )
  .digest('hex')
  .slice(0, 8)

async function deleteList(list) {
  await admin.deleteRows(`settlements?community_id=eq.${list.id}`)
  await admin.deleteRows(`expenses?community_id=eq.${list.id}`)
  const deleted = await admin.deleteRows(`communities?id=eq.${list.id}`)
  if (deleted !== 1) throw new Error(`se esperaba borrar 1 lista y han sido ${deleted}`)
  for (const { bucket, paths } of photos.get(list.id)) {
    const removed = await admin.deleteFiles(bucket, paths)
    if (removed !== paths.length) {
      throw new Error(`lista borrada, pero ${removed} de ${paths.length} fotos de ${bucket}`)
    }
  }
}

if (targets.length === 0) {
  console.log('\nNo hay nada que borrar.')
} else if (requestedCode === null) {
  console.log(
    '\nVista previa: no se ha borrado nada. Para borrar exactamente estas, desde Git Bash:',
  )
  console.log(`npm run test-lists -- --delete ${code}`)
} else if (requestedCode !== code) {
  console.error(
    `\nNo se borra nada: el código «${requestedCode}» no es el de estas listas (${code}).`,
  )
  process.exitCode = 1
} else if (shared.images.length > 0) {
  console.error('\nNo se borra nada: una lista que se queda usa fotos de estas.')
  process.exitCode = 1
} else {
  let done = 0
  try {
    for (const list of targets) {
      await deleteList(list)
      done += 1
    }
  } catch (error) {
    console.error(`\nParado en «${targets[done].name}» ${targets[done].id}: ${error.message}`)
    process.exitCode = 1
  }
  const remaining = new Set((await readCommunities()).map(({ id }) => id))
  const targetIds = new Set(targets.map(({ id }) => id))
  const lost = communities.filter(({ id }) => !targetIds.has(id) && !remaining.has(id))
  console.log(`\n${done} de ${targets.length} listas borradas. Quedan ${remaining.size}.`)
  if (lost.length > 0) {
    console.error(
      `Faltan ${lost.length} listas que no estaban en el plan: ${lost.map(({ id }) => id).join(', ')}`,
    )
    process.exitCode = 1
  }
}
