import { setTimeout as sleep } from 'node:timers/promises'

export function createAdminClient(scriptName) {
  const url = process.env.EXPO_PUBLIC_SUPABASE_URL
  const secretKey = process.env.SUPABASE_SECRET_KEY
  if (!url || !secretKey) {
    console.error('Faltan EXPO_PUBLIC_SUPABASE_URL o SUPABASE_SECRET_KEY en .env.')
    console.error(`Lánzalo con:  npm run ${scriptName}`)
    process.exit(1)
  }
  const headers = { apikey: secretKey, Authorization: `Bearer ${secretKey}` }

  async function request(path, options = {}, attemptsLeft = 5) {
    const response = await fetch(`${url}${path}`, {
      ...options,
      headers: { ...headers, ...options.headers },
      signal: AbortSignal.timeout(20000),
    })
    if (response.ok) return response
    const body = await response.text()
    const rejectedByClockSkew = response.status === 401 && body.includes('PGRST303')
    if (rejectedByClockSkew && attemptsLeft > 1) {
      await sleep(1000)
      return request(path, options, attemptsLeft - 1)
    }
    throw new Error(`HTTP ${response.status} en ${path}: ${body.slice(0, 200)}`)
  }

  async function select(path) {
    const pageSize = 1000
    const rows = []
    for (let offset = 0; ; offset += pageSize) {
      const page = await (
        await request(`/rest/v1/${path}&limit=${pageSize}&offset=${offset}`)
      ).json()
      rows.push(...page)
      if (page.length < pageSize) return rows
    }
  }

  async function listFolder(bucket, prefix) {
    const pageSize = 1000
    const entries = []
    for (let offset = 0; ; offset += pageSize) {
      const response = await request(`/storage/v1/object/list/${bucket}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prefix, limit: pageSize, offset }),
      })
      const page = await response.json()
      entries.push(...page)
      if (page.length < pageSize) return entries
    }
  }

  async function countUsers() {
    let total = 0
    for (let page = 1; ; page += 1) {
      const body = await (await request(`/auth/v1/admin/users?per_page=1000&page=${page}`)).json()
      total += body.users.length
      if (body.users.length < 1000) return total
    }
  }

  async function deleteRows(path) {
    const response = await request(`/rest/v1/${path}`, {
      method: 'DELETE',
      headers: { Prefer: 'return=representation' },
    })
    return (await response.json()).length
  }

  async function deleteFiles(bucket, paths) {
    if (paths.length === 0) return 0
    const response = await request(`/storage/v1/object/${bucket}`, {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ prefixes: paths }),
    })
    return (await response.json()).length
  }

  return { select, listFolder, countUsers, deleteRows, deleteFiles }
}

export const IMAGE_BUCKETS = ['item-images', 'recipe-images']
