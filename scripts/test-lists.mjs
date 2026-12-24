import { createAdminClient, IMAGE_BUCKETS } from './lib/supabase-admin.mjs'
import { isTestList, newestOfName } from './lib/test-lists.ts'

const PHONE_LIST = 'E2E PIN'
const admin = createAdminClient('test-lists')

const communities = await admin.select('communities?select=id,name,created_at&order=created_at')
const lists = communities
  .filter(({ name }) => isTestList(name))
  .map(({ id, name, created_at: createdAt }) => ({ id, name, createdAt }))
const keep = newestOfName(lists, PHONE_LIST)

async function describe(list) {
  const [members, items, expenses, ...photos] = await Promise.all([
    admin.select(`members?select=id&community_id=eq.${list.id}`),
    admin.select(`items?select=id&community_id=eq.${list.id}`),
    admin.select(`expenses?select=id&community_id=eq.${list.id}`),
    ...IMAGE_BUCKETS.map((bucket) => admin.listFolder(bucket, list.id)),
  ])
  return {
    lista: list.name,
    creada: list.createdAt.slice(0, 16).replace('T', ' '),
    miembros: members.length,
    artículos: items.length,
    gastos: expenses.length,
    fotos: photos.flat().length,
    propuesta: list.id === keep?.id ? 'conservar' : 'borrar',
    id: list.id,
  }
}

const rows = []
for (let i = 0; i < lists.length; i += 10) {
  rows.push(...(await Promise.all(lists.slice(i, i + 10).map(describe))))
}

console.log(`${communities.length} listas en total, ${lists.length} de prueba.\n`)
if (rows.length > 0) console.table(rows)
if (keep) {
  console.log(
    `\n«${PHONE_LIST}» más reciente: puede ser la que está abierta en el POCO, por eso se conserva.`,
  )
}
console.log('\nEsto es solo una vista previa: esta orden no sabe borrar.')
